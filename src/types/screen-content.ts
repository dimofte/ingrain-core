/**
 * JSONB Content Type Definitions for Lesson Screens
 *
 * These interfaces define the structure of the `content` JSONB column
 * in the `screens` table, discriminated by `screen_type`.
 *
 * @see specs/lesson-integration/spec.md for requirements
 * @see supabase/migrations/20251209182146_initial_schema.sql for DB schema
 */

// =============================================================================
// Info Screen
// =============================================================================

/**
 * Content for information/theory screens.
 * Displays title (optional) and paragraphs with tap-to-reveal behavior.
 */
export interface InfoScreenContent {
  /** Screen title - optional, some screens have no title */
  title?: string;
  /** Array of paragraph strings, revealed one at a time */
  paragraphs: string[];
}

// =============================================================================
// MCQ Single Select
// =============================================================================

/**
 * Option for single-select MCQ.
 * Exactly one option should have isCorrect: true.
 */
export interface MCQOption {
  /** Unique identifier for this option */
  id: string;
  /** Display text for the option */
  text: string;
  /** Whether this is the correct answer */
  isCorrect: boolean;
  /**
   * Feedback shown when this option is selected incorrectly.
   * Required for incorrect options; optional for the correct option.
   */
  feedback?: string;
}

/**
 * Content for single-select MCQ screens.
 * User selects one answer, sees feedback based on correctness.
 */
export interface MCQSingleContent {
  /** The question text */
  question: string;
  /** Available answer options (typically 3) */
  options: MCQOption[];
  /** Feedback shown when user selects the correct answer */
  correctFeedback: string;
}

// =============================================================================
// MCQ Multi Select
// =============================================================================

/**
 * Option for multi-select MCQ.
 * Multiple options can have isCorrect: true.
 * All options require feedback for stacked display on incorrect.
 */
export interface MCQMultiOption {
  /** Unique identifier for this option */
  id: string;
  /** Display text for the option */
  text: string;
  /** Whether this option should be selected */
  isCorrect: boolean;
  /**
   * Feedback for this option.
   * Required for all options - shown stacked when user answers incorrectly.
   */
  feedback: string;
}

/**
 * Content for multi-select MCQ screens.
 * User selects multiple answers, sees stacked feedback for mistakes.
 */
export interface MCQMultiContent {
  /** The question text */
  question: string;
  /** Available answer options with individual feedback */
  options: MCQMultiOption[];
  /** Feedback shown when user selects all correct and no incorrect */
  correctFeedback: string;
}

// =============================================================================
// Ordering
// =============================================================================

/**
 * A phrase/fragment to be ordered by the user.
 */
export interface OrderingPhrase {
  /** Unique identifier for this phrase */
  id: string;
  /** The text content of the phrase */
  text: string;
  /**
   * Correct position in the sequence (1-indexed).
   * Values must be unique and consecutive starting from 1.
   */
  correctOrder: number;
  /**
   * Error piece — one short line about this phrase's relationship to its
   * predecessor (the phrase with `correctOrder - 1`). Shown when the learner
   * places this phrase anywhere BEFORE that predecessor (relative order, not
   * adjacency). Never present on `correctOrder: 1`.
   * Optional: older content carries none.
   */
  feedback?: string;
}

/**
 * Content for ordering exercise screens.
 * User arranges phrases in correct sequence.
 */
export interface OrderingContent {
  /** The question/instruction text */
  question: string;
  /** Phrases to be arranged (displayed shuffled) */
  phrases: OrderingPhrase[];
  /**
   * Completion line shown once the sequence is right — what the order buys,
   * never a restatement of the sequence. Optional.
   */
  correctFeedback?: string;
}

// =============================================================================
// Matching
// =============================================================================

/**
 * A pair of items to be matched by the user.
 * Left items displayed in one column, right items shuffled in another.
 */
export interface MatchingPair {
  /** Unique identifier for the left item */
  leftId: string;
  /** Text for the left item */
  leftText: string;
  /** Unique identifier for the right item */
  rightId: string;
  /** Text for the right item */
  rightText: string;
}

/**
 * Content for matching exercise screens.
 * User matches items from left column to right column.
 */
export interface MatchingContent {
  /** The question/instruction text */
  question: string;
  /** Pairs of items to be matched (right column displayed shuffled) */
  pairs: MatchingPair[];
}

// =============================================================================
// Type Utilities
// =============================================================================

/**
 * Valid screen types matching database CHECK constraint.
 */
export type ScreenType =
  | 'info'
  | 'multiple_choice_single'
  | 'multiple_choice_multi'
  | 'ordering'
  | 'matching';

/**
 * Map from screen_type to its content interface.
 */
export type ScreenContentMap = {
  info: InfoScreenContent;
  multiple_choice_single: MCQSingleContent;
  multiple_choice_multi: MCQMultiContent;
  ordering: OrderingContent;
  matching: MatchingContent;
};

/**
 * Get content type for a given screen type.
 * Usage: ScreenContentFor<'info'> => InfoScreenContent
 */
export type ScreenContentFor<T extends ScreenType> = ScreenContentMap[T];

/**
 * Union type of all possible screen content.
 */
export type AnyScreenContent =
  | InfoScreenContent
  | MCQSingleContent
  | MCQMultiContent
  | OrderingContent
  | MatchingContent;
