/**
 * Lesson Player State Types
 *
 * Types for managing lesson player progress during a session.
 * Progress is NOT persisted between sessions per FR-031.
 */

/**
 * Result of completing a screen.
 * - 'info': Information screen (always green dot)
 * - 'correct': Exercise answered correctly (green dot)
 * - 'incorrect': Exercise answered incorrectly (red dot)
 */
export type ScreenResult = 'info' | 'correct' | 'incorrect';

/**
 * Progress state for a single screen.
 */
export interface ScreenProgress {
  /** Whether the screen has been completed */
  completed: boolean;
  /** Result of the screen completion (null if not completed) */
  result: ScreenResult | null;
}

/**
 * Lesson player state.
 * Manages navigation and progress tracking during a lesson session.
 */
export interface LessonPlayerState {
  /** Index of the current screen (0-indexed) */
  currentIndex: number;
  /** Total number of screens in the lesson */
  totalScreens: number;
  /** Progress for each screen, indexed by screen position */
  screenResults: (ScreenResult | null)[];
  /** Whether the exit confirmation sheet is open */
  showExitSheet: boolean;
}

/**
 * Progress dot color based on screen state.
 * Matches FR-009 through FR-012.
 */
export type ProgressDotColor = 'success' | 'accent' | 'primary' | 'neutral';

/**
 * Get the appropriate dot color for a screen.
 *
 * @param index - Screen index (0-indexed)
 * @param currentIndex - Current screen index
 * @param result - Screen result (null if not completed)
 * @returns The color to use for the progress dot
 */
export function getProgressDotColor(
  index: number,
  currentIndex: number,
  result: ScreenResult | null
): ProgressDotColor {
  // Current screen is always primary
  if (index === currentIndex) {
    return 'primary';
  }

  // Completed screens based on result
  if (result !== null) {
    if (result === 'incorrect') {
      return 'accent'; // Red for incorrect
    }
    return 'success'; // Green for correct/info
  }

  // Upcoming screens are neutral
  return 'neutral';
}
