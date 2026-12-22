/**
 * Screen renderer functions for the LessonPlayer.
 *
 * These functions handle the rendering logic for different screen types
 * in regular, retry, and review contexts.
 *
 * Uses a unified renderExerciseScreen helper to reduce duplication across
 * the three rendering contexts (regular, retry, review).
 */

import type { ReactNode } from 'react';
import type { TypedScreen } from '@/types/screen';
import type { ScreenResult } from '@/types/lesson-player';
import type {
  AnyScreenContent,
  ScreenType,
  InfoScreenContent,
  MCQSingleContent,
  MCQMultiContent,
  OrderingContent,
  MatchingContent,
} from '@/types/screen-content';
import type { RetryQueueItem, ReviewExercise } from '@/types/exercise-mistakes';
import type { ScreenWithReviewInfo } from '@/lib/lesson-utils';

import {
  InformationScreen,
  MCQScreen,
  MultiSelectScreen,
  OrderingScreen,
  MatchingScreen,
} from '../screens';
import { RetryIndicator } from './RetryIndicator';

// ============================================================================
// Types
// ============================================================================

interface CommonScreenProps {
  key: string;
  totalScreens: number;
  currentScreen: number;
  screenResults: (ScreenResult | null)[];
  onClose: () => void;
  retryIndicator?: ReactNode;
}

type OnCompleteHandler = (result: ScreenResult, selectedAnswer?: unknown) => void;

// ============================================================================
// Unified Exercise Screen Renderer
// ============================================================================

/**
 * Renders an exercise screen based on screen type and content.
 * This is the core rendering logic shared by regular, retry, and review contexts.
 *
 * @param screenType - The type of screen to render
 * @param content - The screen content (question, options, etc.)
 * @param commonProps - Props shared by all screen components
 * @param onComplete - Callback when user completes the screen
 * @param context - Context for error messages ('screen', 'retry', 'review')
 * @returns The rendered screen component or null if rendering fails
 */
function renderExerciseScreen(
  screenType: ScreenType | string,
  content: AnyScreenContent,
  commonProps: CommonScreenProps,
  onComplete: OnCompleteHandler,
  context: 'screen' | 'retry' | 'review'
): ReactNode {
  try {
    switch (screenType) {
      case 'multiple_choice_single': {
        const mcqContent = content as MCQSingleContent;
        return (
          <MCQScreen
            {...commonProps}
            question={mcqContent.question}
            options={mcqContent.options}
            correctFeedback={mcqContent.correctFeedback}
            onComplete={(isCorrect: boolean, selectedAnswer?: unknown) =>
              onComplete(isCorrect ? 'correct' : 'incorrect', selectedAnswer)
            }
          />
        );
      }

      case 'multiple_choice_multi': {
        const multiContent = content as MCQMultiContent;
        return (
          <MultiSelectScreen
            {...commonProps}
            question={multiContent.question}
            options={multiContent.options}
            correctFeedback={multiContent.correctFeedback}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      case 'ordering': {
        const orderingContent = content as OrderingContent;
        return (
          <OrderingScreen
            {...commonProps}
            question={orderingContent.question}
            phrases={orderingContent.phrases}
            correctFeedback={orderingContent.correctFeedback}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      case 'matching': {
        const matchingContent = content as MatchingContent;
        return (
          <MatchingScreen
            {...commonProps}
            question={matchingContent.question}
            pairs={matchingContent.pairs}
            onComplete={(isCorrect: boolean) => onComplete(isCorrect ? 'correct' : 'incorrect')}
          />
        );
      }

      default: {
        console.error(`Unknown screen_type in ${context}: ${screenType}`);
        // For retry/review, skip unknown types; for regular screens, treat as info
        onComplete(context === 'screen' ? 'info' : 'correct');
        return null;
      }
    }
  } catch (e) {
    console.error(`Malformed content in ${context}:`, e);
    onComplete(context === 'screen' ? 'info' : 'correct');
    return null;
  }
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Render a screen based on ScreenWithReviewInfo.
 * Handles both regular screens and cross-lesson review exercises.
 */
export function renderScreenWithReviewInfo(
  screenInfo: ScreenWithReviewInfo,
  totalScreens: number,
  currentIndex: number,
  screenResults: (ScreenResult | null)[],
  onComplete: OnCompleteHandler,
  onClose: () => void
): ReactNode {
  if (screenInfo.isReview && screenInfo.reviewExercise) {
    // Cross-lesson review - render with "Recap past mistake" indicator
    return renderReviewExercise(
      screenInfo.reviewExercise,
      totalScreens,
      currentIndex,
      screenResults,
      onComplete,
      onClose
    );
  }

  if (screenInfo.screen) {
    // Regular screen
    return renderScreen(
      screenInfo.screen,
      totalScreens,
      currentIndex,
      screenResults,
      onComplete,
      onClose,
      screenInfo.screen.id
    );
  }

  return null;
}

/**
 * Render a same-lesson retry exercise with RetryIndicator.
 */
export function renderRetryScreen(
  retryItem: RetryQueueItem,
  totalScreens: number,
  currentIndex: number,
  screenResults: (ScreenResult | null)[],
  onComplete: OnCompleteHandler,
  onClose: () => void,
  indicatorType: 'same-lesson' | 'cross-lesson',
  attemptNumber: number = 0
): ReactNode {
  const commonProps: CommonScreenProps = {
    key: `retry-${retryItem.screenId}-${currentIndex}-${attemptNumber}`,
    totalScreens,
    currentScreen: currentIndex,
    screenResults,
    onClose,
    retryIndicator: <RetryIndicator type={indicatorType} />,
  };

  return renderExerciseScreen(
    retryItem.screenType,
    retryItem.content,
    commonProps,
    onComplete,
    'retry'
  );
}

// ============================================================================
// Internal Helpers (not exported)
// ============================================================================

/**
 * Render a cross-lesson review exercise with "Recap past mistake" indicator.
 */
function renderReviewExercise(
  review: ReviewExercise,
  totalScreens: number,
  currentIndex: number,
  screenResults: (ScreenResult | null)[],
  onComplete: OnCompleteHandler,
  onClose: () => void
): ReactNode {
  const commonProps: CommonScreenProps = {
    key: `review-${review.mistakeId}-${currentIndex}`,
    totalScreens,
    currentScreen: currentIndex,
    screenResults,
    onClose,
    retryIndicator: <RetryIndicator type="cross-lesson" />,
  };

  return renderExerciseScreen(review.screenType, review.content, commonProps, onComplete, 'review');
}

/**
 * Render the appropriate screen component based on screen_type.
 * Handles info screens specially (not exercises).
 * Uses screenId as key to ensure React creates fresh component instances.
 */
function renderScreen(
  screen: TypedScreen,
  totalScreens: number,
  currentIndex: number,
  screenResults: (ScreenResult | null)[],
  onComplete: OnCompleteHandler,
  onClose: () => void,
  screenId: string
): ReactNode {
  const commonProps: CommonScreenProps = {
    key: screenId,
    totalScreens,
    currentScreen: currentIndex,
    screenResults,
    onClose,
  };

  // Info screens are special - not exercises, just content
  if (screen.screen_type === 'info') {
    try {
      const content = screen.content as InfoScreenContent;
      return (
        <InformationScreen
          {...commonProps}
          title={content.title}
          paragraphs={content.paragraphs}
          onContinue={() => onComplete('info')}
        />
      );
    } catch (e) {
      console.error(`Malformed content in info screen ${screen.id}:`, e);
      onComplete('info');
      return null;
    }
  }

  // All other screen types are exercises
  return renderExerciseScreen(
    screen.screen_type,
    screen.content as AnyScreenContent,
    commonProps,
    onComplete,
    'screen'
  );
}
