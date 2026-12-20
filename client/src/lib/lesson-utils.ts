/**
 * Utility functions for lesson flow manipulation.
 *
 * @see specs/adaptive-repetition-queue/spec.md
 */

import type { TypedScreen } from '@/types/screen';
import type { ExerciseMistake, ReviewExercise } from '@/types/exercise-mistakes';

/**
 * Represents a screen in the lesson flow, which can be either:
 * - An original lesson screen
 * - An injected review exercise
 */
export interface ScreenWithReviewInfo {
  /** Original screen (null for review exercises) */
  screen: TypedScreen | null;
  /** Review exercise data (null for original screens) */
  reviewExercise: ReviewExercise | null;
  /** Whether this is a review exercise */
  isReview: boolean;
}

/**
 * Minimum screen count for review injection.
 * Lessons with fewer screens skip review injection.
 *
 * @see specs/adaptive-repetition-queue/spec.md FR-020
 */
const MIN_SCREENS_FOR_REVIEW = 6;

/**
 * Calculate injection positions for review exercises.
 * Reviews are placed at approximately 1/3 and 2/3 through the lesson.
 *
 * @param screenCount - Total number of original screens
 * @param reviewCount - Number of reviews to inject (0, 1, or 2)
 * @returns Array of positions where reviews should be inserted
 */
function calculateInjectionPositions(screenCount: number, reviewCount: number): number[] {
  if (reviewCount === 0 || screenCount < MIN_SCREENS_FOR_REVIEW) {
    return [];
  }

  // Calculate 1/3 and 2/3 positions
  const oneThird = Math.floor(screenCount / 3);
  const twoThirds = Math.floor((screenCount * 2) / 3);

  if (reviewCount === 1) {
    // Single review at 1/3 position
    return [oneThird];
  }

  // Two reviews at 1/3 and 2/3
  // Ensure they're not back-to-back (at least 1 screen apart)
  const adjustedTwoThirds = Math.max(twoThirds, oneThird + 2);

  return [oneThird, adjustedTwoThirds];
}

/**
 * Convert a mistake record to a review exercise for injection.
 */
function mistakeToReviewExercise(mistake: ExerciseMistake, position: number): ReviewExercise {
  return {
    mistakeId: mistake.id,
    screenId: mistake.screenId,
    screenType: mistake.screenType,
    content: mistake.content,
    reviewType: 'cross-lesson',
    position,
  };
}

/**
 * Inject review exercises into a lesson's screen flow.
 *
 * Positions reviews at ~1/3 and ~2/3 through the lesson.
 * Validates:
 * - Minimum screen count (< 6 screens = no reviews)
 * - No back-to-back reviews
 * - Maximum 2 reviews per lesson
 *
 * @param screens - Original lesson screens
 * @param mistakes - Eligible mistakes for review (max 2 expected)
 * @returns Combined screen list with reviews injected
 *
 * @see specs/adaptive-repetition-queue/spec.md FR-012, FR-013, FR-020
 */
export function injectReviewExercises(
  screens: TypedScreen[],
  mistakes: ExerciseMistake[]
): ScreenWithReviewInfo[] {
  // Skip injection for short lessons
  if (screens.length < MIN_SCREENS_FOR_REVIEW) {
    return screens.map((screen) => ({
      screen,
      reviewExercise: null,
      isReview: false,
    }));
  }

  // No mistakes = no reviews
  if (mistakes.length === 0) {
    return screens.map((screen) => ({
      screen,
      reviewExercise: null,
      isReview: false,
    }));
  }

  // Calculate positions for reviews
  const positions = calculateInjectionPositions(screens.length, mistakes.length);

  // Build the combined flow
  const result: ScreenWithReviewInfo[] = [];
  let reviewIndex = 0;

  for (let i = 0; i < screens.length; i++) {
    // Check if we should inject a review at this position
    if (reviewIndex < positions.length && i === positions[reviewIndex]) {
      const mistake = mistakes[reviewIndex];
      if (mistake) {
        result.push({
          screen: null,
          reviewExercise: mistakeToReviewExercise(mistake, result.length),
          isReview: true,
        });
      }
      reviewIndex++;
    }

    // Add the original screen
    result.push({
      screen: screens[i],
      reviewExercise: null,
      isReview: false,
    });
  }

  return result;
}

/**
 * Get the total screen count including injected reviews.
 * Useful for progress display.
 */
export function getTotalScreenCount(originalScreenCount: number, reviewCount: number): number {
  if (originalScreenCount < MIN_SCREENS_FOR_REVIEW) {
    return originalScreenCount;
  }
  return originalScreenCount + Math.min(reviewCount, 2);
}
