/**
 * Custom hook that manages all LessonPlayer state and business logic.
 *
 * Handles:
 * - Screen navigation and progress tracking
 * - Same-lesson retry queue (failed exercises repeat at end)
 * - Cross-lesson review handling (past mistakes from other lessons)
 * - Mistake recording and mastery tracking
 */

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';

import { useLessonScreensWithReviews } from '@/hooks/useLessonScreens';
import { usePacedCourseStructure } from '@/hooks/usePacing';
import {
  useRecordMistake,
  useMarkMastered,
  useUpdateMistakeAttempt,
} from '@/hooks/useExerciseMistakes';
import { useCompleteLesson, getLocalDateString } from '@/hooks/useLessonProgress';
import { fetchLessonQuestCount } from '@/lib/api/quests';
import { useAuthStore } from '@/stores/useAuthStore';
import type { ScreenResult } from '@/types/lesson-player';
import type { AnyScreenContent, ScreenType } from '@/types/screen-content';
import type { RetryQueueItem } from '@/types/exercise-mistakes';
import type { ScreenWithReviewInfo } from '@/lib/lesson-utils';

interface UseLessonPlayerOptions {
  lessonId: string;
  /**
   * Course ID for cache invalidation on lesson completion.
   */
  courseId: string;
  /**
   * When true, lesson is in review/practice mode (consequence-free).
   * Mistakes are NOT recorded and retry queue is NOT updated.
   * @see FR-005a in specs/adaptive-repetition-queue/spec.md
   */
  isReviewMode?: boolean;
}

/**
 * Return type for useLessonPlayer hook.
 * Contains all state and handlers needed by LessonPlayer component.
 */
export interface UseLessonPlayerResult {
  // Data fetching state
  /** Whether screens are still loading */
  isLoading: boolean;
  /** Whether an error occurred during fetch */
  isError: boolean;
  /** Error object if fetch failed */
  error: Error | null;
  /** Screens with cross-lesson reviews injected at ~1/3 and ~2/3 points */
  screensWithReviews: ScreenWithReviewInfo[] | undefined;

  // Navigation state
  /** Current screen index for progress display (accounts for retry phase) */
  displayIndex: number;
  /** Total number of screens including retry queue */
  totalScreens: number;
  /** Results for each screen (correct/incorrect/info/null) */
  screenResults: (ScreenResult | null)[];

  // Retry state
  /** Whether we're in the retry phase (after all screens completed) */
  isRetryPhase: boolean;
  /** Current retry queue item being displayed */
  currentRetryItem: RetryQueueItem | null;
  /** Attempt counter to force component re-render on repeated failures */
  retryAttempt: number;

  // Current screen
  /** Current screen info (null during retry phase) */
  currentScreenInfo: ScreenWithReviewInfo | null;

  // UI state
  /** Whether exit confirmation sheet is visible */
  showExitSheet: boolean;
  /** Whether the post-lesson completion sheet is visible */
  showCompleteSheet: boolean;
  /** Number of quests the just-completed lesson unlocked (drives the sheet copy) */
  unlockedQuestCount: number;
  /** The next lesson is a primer held by the daily pacing limit — hide "Continue learning" */
  hideContinueOnComplete: boolean;

  // Handlers
  /** Called when user completes a screen (correct/incorrect/info) */
  handleScreenComplete: (result: ScreenResult, selectedAnswer?: unknown) => void;
  /** Called when user taps close button */
  handleClose: () => void;
  /**
   * QA-only (gated on `users.qa_mode`): completes the lesson immediately,
   * treating every screen as answered correctly. Runs the normal completion
   * path — no mistakes recorded, no mastery changes.
   * REMOVE WITH THE SKIP-LESSON FEATURE — see docs/ops/qa-dev-notes.md
   */
  skipLesson: () => void;
  /** Called when user taps "Continue learning" in exit sheet */
  handleContinueLearning: () => void;
  /** Called when user confirms leaving lesson */
  handleLeave: () => void;
  /** Completion sheet: continue with lessons (→ lesson list) */
  handleGoToLessons: () => void;
  /** Completion sheet: open the Daily Practice catalog */
  handleGoToPractice: () => void;
  /** Completion sheet: go to the dashboard (no quests unlocked) */
  handleGoToDashboard: () => void;
}

export function useLessonPlayer({
  lessonId,
  courseId,
  isReviewMode = false,
}: UseLessonPlayerOptions): UseLessonPlayerResult {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);

  // Fetch screens with cross-lesson reviews injected
  const {
    screens: screensWithReviews,
    isLoading,
    isError,
    error,
  } = useLessonScreensWithReviews(lessonId, userId);

  // Mutation for persisting lesson completion
  const completeLessonMutation = useCompleteLesson();

  // Pacing for the *next* lesson. Both inputs are optimistically updated by the
  // completion mutation, so by the time the sheet opens this already reflects the
  // lesson that was just finished — offline included.
  const { data: pacedSections } = usePacedCourseStructure(courseId);
  const hideContinueOnComplete = useMemo(
    () =>
      (pacedSections ?? []).some((section) =>
        section.topics.some((topic) =>
          topic.lessons.some((lesson) => lesson.status === 'current' && lesson.pacing !== 'none')
        )
      ),
    [pacedSections]
  );

  // Mutations for mistake tracking
  const recordMistake = useRecordMistake();
  const markMastered = useMarkMastered();
  const updateMistakeAttempt = useUpdateMistakeAttempt();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [screenResults, setScreenResults] = useState<(ScreenResult | null)[]>([]);
  const [showExitSheet, setShowExitSheet] = useState(false);
  const [showCompleteSheet, setShowCompleteSheet] = useState(false);
  const [unlockedQuestCount, setUnlockedQuestCount] = useState(0);

  // Same-lesson retry queue state (US1)
  const [retryQueue, setRetryQueue] = useState<RetryQueueItem[]>([]);
  const [isRetryPhase, setIsRetryPhase] = useState(false);
  const [currentRetryIndex, setCurrentRetryIndex] = useState(0);
  const [retryAttempt, setRetryAttempt] = useState(0); // Force re-render on incorrect retry

  // Track if this is the initial mount vs returning to the screen
  const hasInitialized = useRef(false);

  // Reset state when returning to lesson after navigating away (e.g., quit + come back)
  // Skip on initial mount to avoid resetting before the lesson loads
  useFocusEffect(
    useCallback(() => {
      if (hasInitialized.current) {
        // Returning to screen - reset all state
        setCurrentIndex(0);
        setScreenResults([]);
        setShowExitSheet(false);
        setShowCompleteSheet(false);
        setRetryQueue([]);
        setIsRetryPhase(false);
        setCurrentRetryIndex(0);
        setRetryAttempt(0);
      } else {
        // Initial mount - mark as initialized
        hasInitialized.current = true;
      }
    }, [])
  );

  // Initialize results array when screens load
  useEffect(() => {
    if (
      screensWithReviews &&
      screensWithReviews.length > 0 &&
      screenResults.length !== screensWithReviews.length
    ) {
      setScreenResults(new Array(screensWithReviews.length).fill(null));
    }
  }, [screensWithReviews, screenResults.length]);

  // Navigate to lesson list (not back, which could go to dashboard)
  const navigateToLessonList = useCallback(() => {
    router.replace('/lessons');
  }, [router]);

  // Complete lesson. In review mode there's no completion to persist, so just
  // return to the list. Otherwise persist (offline-capable) and show the
  // post-lesson sheet — the user chooses to keep learning or go to practice.
  const finishLesson = useCallback(() => {
    if (isReviewMode || !userId) {
      navigateToLessonList();
      return;
    }
    // Fire-and-forget: the mutation optimistically advances progress and, if
    // offline, is paused + persisted to resume on reconnect (Constitution III).
    completeLessonMutation.mutate({
      userId,
      lessonId,
      courseId,
      localDate: getLocalDateString(),
    });
    // Show the completion sheet once we know how many quests this lesson unlocks
    // (best-effort; offline just yields the neutral copy).
    fetchLessonQuestCount(lessonId)
      .then((n) => setUnlockedQuestCount(n))
      .catch(() => setUnlockedQuestCount(0))
      .finally(() => setShowCompleteSheet(true));
  }, [isReviewMode, userId, lessonId, courseId, completeLessonMutation, navigateToLessonList]);

  const handleGoToLessons = useCallback(() => {
    setShowCompleteSheet(false);
    navigateToLessonList();
  }, [navigateToLessonList]);

  const handleGoToPractice = useCallback(() => {
    setShowCompleteSheet(false);
    router.replace('/quests');
  }, [router]);

  const handleGoToDashboard = useCallback(() => {
    setShowCompleteSheet(false);
    router.replace('/');
  }, [router]);

  // Helper to move to next screen or enter retry phase or complete
  const moveToNextOrComplete = useCallback(() => {
    if (screensWithReviews && currentIndex < screensWithReviews.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // End of regular screens - check retry queue
      setRetryQueue((currentQueue) => {
        if (currentQueue.length > 0) {
          // Enter retry phase
          setIsRetryPhase(true);
          setCurrentRetryIndex(0);
        } else {
          // No retries needed - complete lesson
          finishLesson();
        }
        return currentQueue;
      });
    }
  }, [screensWithReviews, currentIndex, finishLesson]);

  const handleScreenComplete = useCallback(
    (result: ScreenResult, selectedAnswer?: unknown) => {
      // Handle retry phase separately (US1)
      if (isRetryPhase) {
        if (result === 'correct') {
          // Correct answer in retry - move to next retry item or complete lesson
          if (currentRetryIndex < retryQueue.length - 1) {
            setCurrentRetryIndex((prev) => prev + 1);
            setRetryAttempt(0); // Reset attempt counter for next retry item
          } else {
            // All retries complete - lesson done
            finishLesson();
          }
        } else {
          // Incorrect in retry phase - increment attempt to force component re-render
          // Note: We don't record mistake again in retry phase (same-lesson retry doesn't mark mastery)
          setRetryAttempt((prev) => prev + 1);
        }
        return;
      }

      // Regular screen flow (including cross-lesson reviews)
      const currentScreenInfo = screensWithReviews?.[currentIndex];
      if (!currentScreenInfo) return;

      // Handle cross-lesson review exercises (US2)
      if (currentScreenInfo.isReview && currentScreenInfo.reviewExercise && userId) {
        const review = currentScreenInfo.reviewExercise;
        if (result === 'correct') {
          // Correct - mark as mastered (US2)
          markMastered.mutate({ userId, screenId: review.screenId });
        } else {
          // Incorrect - update attempt but keep in queue (US2)
          updateMistakeAttempt.mutate({ userId, screenId: review.screenId, selectedAnswer });
        }
        // Record result and move on (don't add to retry queue for cross-lesson reviews)
        setScreenResults((prev) => {
          const newResults = [...prev];
          newResults[currentIndex] = result;
          return newResults;
        });
        moveToNextOrComplete();
        return;
      }

      // Regular screen (not a review)
      const currentScreen = currentScreenInfo.screen;
      if (!currentScreen) return;

      // Record mistake to database on incorrect answer (US5)
      // Skip for info screens, when user is not authenticated, or in review mode (FR-005a)
      // Note: screen_type and content are NOT stored - they're fetched fresh during review
      if (result === 'incorrect' && userId && !isReviewMode) {
        recordMistake.mutate({
          userId,
          screenId: currentScreen.id,
          lessonId,
          selectedAnswer,
        });

        // Add to retry queue for same-lesson retry (US1)
        setRetryQueue((prev) => [
          ...prev,
          {
            screenId: currentScreen.id,
            screenType: currentScreen.screen_type as ScreenType,
            content: currentScreen.content as AnyScreenContent,
            originalPosition: currentIndex,
          },
        ]);
      }

      // Record result for current screen
      setScreenResults((prev) => {
        const newResults = [...prev];
        newResults[currentIndex] = result;
        return newResults;
      });

      moveToNextOrComplete();
    },
    [
      currentIndex,
      screensWithReviews,
      finishLesson,
      userId,
      lessonId,
      recordMistake,
      markMastered,
      updateMistakeAttempt,
      isRetryPhase,
      currentRetryIndex,
      retryQueue.length,
      isReviewMode,
      moveToNextOrComplete,
    ]
  );

  const handleClose = useCallback(() => {
    setShowExitSheet(true);
  }, []);

  // QA-only (gated on `users.qa_mode`): mark every screen correct, drop any
  // pending retries, and run the normal completion path.
  // REMOVE WITH THE SKIP-LESSON FEATURE — see docs/ops/qa-dev-notes.md
  const skipLesson = useCallback(() => {
    setScreenResults(new Array(screensWithReviews?.length ?? 0).fill('correct'));
    setRetryQueue([]);
    setIsRetryPhase(false);
    setCurrentRetryIndex(0);
    setRetryAttempt(0);
    finishLesson();
  }, [screensWithReviews, finishLesson]);

  const handleContinueLearning = useCallback(() => {
    setShowExitSheet(false);
  }, []);

  const handleLeave = useCallback(() => {
    navigateToLessonList();
  }, [navigateToLessonList]);

  // Calculate display values based on phase
  const totalScreens = (screensWithReviews?.length ?? 0) + retryQueue.length;
  const displayIndex = isRetryPhase
    ? (screensWithReviews?.length ?? 0) + currentRetryIndex
    : currentIndex;

  // Get the current screen info
  const currentScreenInfo = isRetryPhase ? null : (screensWithReviews?.[currentIndex] ?? null);
  const currentRetryItem = isRetryPhase ? retryQueue[currentRetryIndex] : null;

  return {
    // Data fetching state
    isLoading,
    isError,
    error,
    screensWithReviews,

    // Navigation state
    displayIndex,
    totalScreens,
    screenResults,

    // Retry state
    isRetryPhase,
    currentRetryItem,
    retryAttempt,

    // Current screen
    currentScreenInfo,

    // UI state
    showExitSheet,
    showCompleteSheet,
    unlockedQuestCount,
    hideContinueOnComplete,

    // Handlers
    handleScreenComplete,
    handleClose,
    skipLesson,
    handleContinueLearning,
    handleLeave,
    handleGoToLessons,
    handleGoToPractice,
    handleGoToDashboard,
  };
}
