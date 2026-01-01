import { useState, useCallback, useEffect, useRef } from 'react';
import { Stack } from 'tamagui';
import { useRouter, useFocusEffect } from 'expo-router';
import { X } from '@tamagui/lucide-icons';

import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useLessonScreens } from '@/hooks/useLessonScreens';
import type { TypedScreen } from '@/types/screen';
import type { ScreenResult } from '@/types/lesson-player';
import type {
  InfoScreenContent,
  MCQSingleContent,
  MCQMultiContent,
  OrderingContent,
  MatchingContent,
} from '@/types/screen-content';

import { InformationScreen } from './InformationScreen';
import { MCQScreen } from './MCQScreen';
import { MultiSelectScreen } from './MultiSelectScreen';
import { OrderingScreen } from './OrderingScreen';
import { MatchingScreen } from './MatchingScreen';
import { ExitConfirmationSheet } from './ExitConfirmationSheet';

interface LessonPlayerProps {
  lessonId: string;
}

/**
 * LessonPlayer - Orchestrates lesson screen navigation and progress tracking.
 *
 * Features:
 * - Fetches screens for the lesson
 * - Tracks current screen index and results
 * - Renders appropriate screen component based on screen_type
 * - Handles exit confirmation
 * - Navigates back to lesson list on completion
 */
export function LessonPlayer({ lessonId }: LessonPlayerProps) {
  const router = useRouter();
  const { data: screens, isLoading, error } = useLessonScreens(lessonId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [screenResults, setScreenResults] = useState<(ScreenResult | null)[]>([]);
  const [showExitSheet, setShowExitSheet] = useState(false);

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
      } else {
        // Initial mount - mark as initialized
        hasInitialized.current = true;
      }
    }, [])
  );

  // Initialize results array when screens load
  useEffect(() => {
    if (screens && screens.length > 0 && screenResults.length !== screens.length) {
      setScreenResults(new Array(screens.length).fill(null));
    }
  }, [screens, screenResults.length]);

  // Navigate to lesson list (not back, which could go to dashboard)
  const navigateToLessonList = useCallback(() => {
    router.replace('/lessons');
  }, [router]);

  const handleScreenComplete = useCallback(
    (result: ScreenResult) => {
      // Record result for current screen
      setScreenResults((prev) => {
        const newResults = [...prev];
        newResults[currentIndex] = result;
        return newResults;
      });

      // Move to next screen or complete lesson
      if (screens && currentIndex < screens.length - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        // Lesson complete - navigate to lesson list
        navigateToLessonList();
      }
    },
    [currentIndex, screens, navigateToLessonList]
  );

  const handleClose = useCallback(() => {
    setShowExitSheet(true);
  }, []);

  const handleContinueLearning = useCallback(() => {
    setShowExitSheet(false);
  }, []);

  const handleLeave = useCallback(() => {
    navigateToLessonList();
  }, [navigateToLessonList]);

  // Loading state
  if (isLoading) {
    return (
      <Stack flex={1} backgroundColor="$background" padding="$5">
        <LoadingSkeleton />
      </Stack>
    );
  }

  // Error state
  if (error) {
    return (
      <Stack flex={1} backgroundColor="$background">
        <EmptyState
          message="Unable to load lesson"
          description="Please try again later"
          icon="⚠️"
        />
      </Stack>
    );
  }

  // Empty screens edge case (T011a)
  if (!screens || screens.length === 0) {
    return (
      <Stack flex={1} backgroundColor="$background" padding="$5" paddingTop="$8">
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
        <EmptyState message="No content available" icon="📭" />
      </Stack>
    );
  }

  const currentScreen = screens[currentIndex];
  const totalScreens = screens.length;

  return (
    <Stack
      flex={1}
      backgroundColor="$background"
      position="relative"
      data-testid="lesson-content-container">
      {renderScreen(
        currentScreen,
        totalScreens,
        currentIndex,
        screenResults,
        handleScreenComplete,
        handleClose,
        currentScreen.id // Pass screen ID for key prop
      )}

      {/* Exit confirmation overlay */}
      {showExitSheet && (
        <ExitConfirmationSheet onContinue={handleContinueLearning} onLeave={handleLeave} />
      )}
    </Stack>
  );
}

/**
 * Render the appropriate screen component based on screen_type.
 * Handles malformed content by logging and treating as info screen.
 * Uses screenId as key to ensure React creates fresh component instances.
 */
function renderScreen(
  screen: TypedScreen,
  totalScreens: number,
  currentIndex: number,
  screenResults: (ScreenResult | null)[],
  onComplete: (result: ScreenResult) => void,
  onClose: () => void,
  screenId: string
) {
  const commonProps = {
    key: screenId, // Force React to create new instance when screen changes
    totalScreens,
    currentScreen: currentIndex,
    screenResults,
    onClose,
  };

  try {
    switch (screen.screen_type) {
      case 'info': {
        const content = screen.content as InfoScreenContent;
        return (
          <InformationScreen
            {...commonProps}
            title={content.title}
            paragraphs={content.paragraphs}
            onContinue={() => onComplete('info')}
          />
        );
      }

      case 'multiple_choice_single': {
        const content = screen.content as MCQSingleContent;
        return (
          <MCQScreen
            {...commonProps}
            question={content.question}
            options={content.options}
            correctFeedback={content.correctFeedback}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      case 'multiple_choice_multi': {
        const content = screen.content as MCQMultiContent;
        return (
          <MultiSelectScreen
            {...commonProps}
            question={content.question}
            options={content.options}
            correctFeedback={content.correctFeedback}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      case 'ordering': {
        const content = screen.content as OrderingContent;
        return (
          <OrderingScreen
            {...commonProps}
            question={content.question}
            phrases={content.phrases}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      case 'matching': {
        const content = screen.content as MatchingContent;
        return (
          <MatchingScreen
            {...commonProps}
            question={content.question}
            pairs={content.pairs}
            onComplete={() => onComplete('correct')} // Matching always green on completion
          />
        );
      }

      default: {
        // Unknown screen type - log and skip (per edge case handling)
        console.error(`Unknown screen_type: ${screen.screen_type}, skipping`);
        onComplete('info');
        return null;
      }
    }
  } catch (e) {
    // Malformed content - log and skip (per T011a edge case handling)
    console.error(`Malformed content in screen ${screen.id}:`, e);
    onComplete('info');
    return null;
  }
}
