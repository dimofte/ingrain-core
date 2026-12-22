/**
 * Type Definitions for Adaptive Exercise Repetition Queue
 *
 * @see specs/adaptive-repetition-queue/spec.md for requirements
 * @see specs/adaptive-repetition-queue/data-model.md for schema
 */

import type { Tables } from './database';
import type { AnyScreenContent, ScreenType } from './screen-content';

/**
 * Raw database row from user_exercise_mistakes table
 */
export type ExerciseMistakeRow = Tables<'user_exercise_mistakes'>;

/**
 * Row returned from JOIN query that includes screen data.
 * Used for cross-lesson reviews where we need screen content.
 *
 * Note: This type omits content/screen_type from the base row since
 * those columns are removed from the table. Instead, screen data
 * comes from the JOIN with screens table.
 */
export interface MistakeWithScreenRow {
  id: string;
  user_id: string | null;
  screen_id: string | null;
  lesson_id: string;
  is_last_correct: boolean | null;
  selected_answer: unknown;
  rep_count: number;
  created_at: string;
  attempted_at: string;
  /** Screen type from screens table (via JOIN) */
  screen_type: string;
  /** Screen content from screens table (via JOIN) */
  content: unknown;
}

/**
 * Typed exercise mistake with screen data for rendering.
 * Screen data is fetched fresh from screens table (not snapshotted).
 */
export interface ExerciseMistake {
  id: string;
  userId: string;
  screenId: string;
  lessonId: string;
  /** Screen type from screens table */
  screenType: ScreenType;
  /** Screen content from screens table (fetched fresh) */
  content: AnyScreenContent;
  isLastCorrect: boolean;
  selectedAnswer: unknown;
  attemptedAt: string;
  createdAt: string;
  repCount: number;
}

/**
 * Review exercise injected into lesson flow
 */
export interface ReviewExercise {
  /** Original mistake record ID */
  mistakeId: string;
  /** Original screen ID */
  screenId: string;
  /** Screen type for component rendering */
  screenType: ScreenType;
  /** Snapshotted exercise content */
  content: AnyScreenContent;
  /** Type of review for visual indicator */
  reviewType: 'same-lesson' | 'cross-lesson';
  /** Position in lesson flow (after injection) */
  position: number;
}

/**
 * Same-lesson retry queue item
 */
export interface RetryQueueItem {
  /** Original screen ID */
  screenId: string;
  /** Screen type for rendering */
  screenType: ScreenType;
  /** Exercise content */
  content: AnyScreenContent;
  /** Position in original lesson (for tracking) */
  originalPosition: number;
}

/**
 * Query parameters for fetching eligible mistakes
 */
export interface EligibleMistakesQuery {
  userId: string;
  currentLessonId: string;
  limit?: number; // default 2
}

/**
 * Result of mistake eligibility check
 */
export interface EligibleMistakesResult {
  mistakes: ExerciseMistake[];
  hasMore: boolean; // True if more than limit available
}

/**
 * Parameters for recording a mistake.
 * Note: screen_type and content are NOT stored - they're fetched fresh during review.
 */
export interface RecordMistakeParams {
  userId: string;
  screenId: string;
  lessonId: string;
  selectedAnswer: unknown;
}

/**
 * Parse database row with joined screen data to typed ExerciseMistake.
 * Used for cross-lesson reviews where we JOIN with screens table.
 */
export function parseMistakeWithScreen(row: MistakeWithScreenRow): ExerciseMistake {
  return {
    id: row.id,
    userId: row.user_id ?? '',
    screenId: row.screen_id ?? '',
    lessonId: row.lesson_id,
    screenType: row.screen_type as ScreenType,
    content: row.content as AnyScreenContent,
    isLastCorrect: row.is_last_correct ?? false,
    selectedAnswer: row.selected_answer,
    attemptedAt: row.attempted_at,
    createdAt: row.created_at,
    repCount: row.rep_count,
  };
}
