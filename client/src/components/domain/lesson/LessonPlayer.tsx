/**
 * LessonPlayer - Orchestrates lesson screen navigation and progress tracking.
 *
 * Features:
 * - Fetches screens for the lesson with cross-lesson review injection
 * - Tracks current screen index and results
 * - Renders appropriate screen component based on screen_type
 * - Handles same-lesson retry (failed exercises repeat at end until correct)
 * - Handles cross-lesson review (past mistakes injected at ~1/3 and ~2/3)
 * - Handles exit confirmation
 * - Navigates back to lesson list on completion
 */

import { useEffect } from 'react';
import { Stack } from 'tamagui';
import { X, TriangleAlert, FileX2, FastForward } from '@tamagui/lucide-icons';

import { CONTENT_MAX_WIDTH } from '@/constants/layout';

import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useFeedbackSheetStore } from '@/stores/useFeedbackSheetStore';
// REMOVE WITH THE SKIP-LESSON FEATURE — see docs/ops/qa-dev-notes.md
import { useUserProfile } from '@/hooks/useUserProfile';

import { useLessonPlayer } from './useLessonPlayer';
import { ExitConfirmationSheet, FeedbackReportSheet, LessonCompleteSheet } from './sheets';
import { renderScreenWithReviewInfo, renderRetryScreen } from './retry';

interface LessonPlayerProps {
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

export function LessonPlayer({ lessonId, courseId, isReviewMode = false }: LessonPlayerProps) {
  const {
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
  } = useLessonPlayer({ lessonId, courseId, isReviewMode });

  // QA-only skip control, gated on the server-side users.qa_mode flag.
  // REMOVE WITH THE SKIP-LESSON FEATURE — see docs/ops/qa-dev-notes.md
  const { data: profile } = useUserProfile();
  const canSkip = profile?.qa_mode === true;

  const setFeedbackScreenContext = useFeedbackSheetStore((s) => s.setScreenContext);
  const closeFeedback = useFeedbackSheetStore((s) => s.close);
  const isFeedbackOpen = useFeedbackSheetStore((s) => s.isOpen);

  // Keep the feedback store's screen identity in sync with the visible screen.
  // Null during retry phase and on injected review exercises -> flag hidden.
  useEffect(() => {
    const screen = !isRetryPhase ? (currentScreenInfo?.screen ?? null) : null;
    setFeedbackScreenContext(
      screen
        ? {
            screenId: screen.id,
            lessonId: screen.lesson_id,
            screenOrder: screen.screen_order,
          }
        : null
    );
  }, [currentScreenInfo, isRetryPhase, setFeedbackScreenContext]);

  // Clear feedback state when leaving the lesson.
  useEffect(
    () => () => {
      closeFeedback();
      setFeedbackScreenContext(null);
    },
    [closeFeedback, setFeedbackScreenContext]
  );

  // Loading state
  if (isLoading) {
    return (
      <Stack flex={1} backgroundColor="$background" alignItems="center">
        <Stack flex={1} width="100%" maxWidth={CONTENT_MAX_WIDTH} padding="$5">
          <LoadingSkeleton />
        </Stack>
      </Stack>
    );
  }

  // Error state
  if (isError || error) {
    return (
      <Stack flex={1} backgroundColor="$background">
        <EmptyState
          message="Unable to load lesson"
          description="Please try again later"
          icon={TriangleAlert}
        />
      </Stack>
    );
  }

  // Empty screens edge case (T011a)
  if (!screensWithReviews || screensWithReviews.length === 0) {
    return (
      <Stack flex={1} backgroundColor="$background" alignItems="center">
        <Stack flex={1} width="100%" maxWidth={CONTENT_MAX_WIDTH} padding="$5" paddingTop="$8">
          {/* Minimal header with just close button */}
          <Stack
            width={32}
            height={32}
            alignItems="center"
            justifyContent="center"
            onPress={handleLeave}
            cursor="pointer"
            borderRadius="$2"
            hoverStyle={{ backgroundColor: '$surface' }}
            pressStyle={{ backgroundColor: '$surface' }}
            accessibilityLabel="Close lesson"
            data-testid="lesson-close-button">
            <X size={20} color="$textTertiary" />
          </Stack>
          <EmptyState message="No content available" icon={FileX2} />
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack
      flex={1}
      backgroundColor="$background"
      position="relative"
      alignItems="center"
      data-testid="lesson-content-container">
      {/* Screen content caps to the shared content column; overlays below stay full-screen */}
      <Stack flex={1} width="100%" maxWidth={CONTENT_MAX_WIDTH}>
        {isRetryPhase && currentRetryItem
          ? // Render same-lesson retry exercise
            renderRetryScreen(
              currentRetryItem,
              totalScreens,
              displayIndex,
              screenResults,
              handleScreenComplete,
              handleClose,
              'same-lesson',
              retryAttempt
            )
          : currentScreenInfo
            ? // Render regular screen or cross-lesson review
              renderScreenWithReviewInfo(
                currentScreenInfo,
                totalScreens,
                displayIndex,
                screenResults,
                handleScreenComplete,
                handleClose
              )
            : null}

        {/* QA-only: complete the lesson without answering. Sits just above the
            shared Check/Continue button; every BottomSheet has a higher zIndex,
            so it is covered whenever a sheet is open.
            REMOVE WITH THE SKIP-LESSON FEATURE — see docs/ops/qa-dev-notes.md */}
        {canSkip && !showExitSheet && !showCompleteSheet && (
          <Stack
            position="absolute"
            bottom={78}
            right={20}
            zIndex={5}
            width={44}
            height={44}
            alignItems="center"
            justifyContent="center"
            onPress={skipLesson}
            cursor="pointer"
            borderRadius={999}
            hoverStyle={{ backgroundColor: '$surface' }}
            pressStyle={{ backgroundColor: '$surface' }}
            accessibilityLabel="Skip lesson (QA)"
            accessibilityRole="button"
            testID="qa-skip-lesson-button"
            data-testid="qa-skip-lesson-button">
            <FastForward size={20} color="$textTertiary" />
          </Stack>
        )}
      </Stack>

      {/* Exit confirmation overlay */}
      {showExitSheet && (
        <ExitConfirmationSheet onContinue={handleContinueLearning} onLeave={handleLeave} />
      )}

      {/* Post-lesson completion overlay */}
      {showCompleteSheet && (
        <LessonCompleteSheet
          questCount={unlockedQuestCount}
          onContinueLearning={handleGoToLessons}
          onSeePractice={handleGoToPractice}
          onGoToDashboard={handleGoToDashboard}
          hideContinue={hideContinueOnComplete}
        />
      )}

      {/* Feedback report overlay */}
      {isFeedbackOpen && <FeedbackReportSheet />}
    </Stack>
  );
}
