/**
 * Screen Entity Types
 *
 * Re-exports content types from screen-content.ts and defines
 * the Screen entity with typed content based on screen_type.
 */

import type { Tables } from './database';
import type { ScreenType, AnyScreenContent } from './screen-content';

// Re-export all content types for convenience
export type {
  ScreenType,
  ScreenContentMap,
  InfoScreenContent,
  MCQSingleContent,
  MCQMultiContent,
  OrderingContent,
  MatchingContent,
  MCQOption,
  MCQMultiOption,
  OrderingPhrase,
  MatchingPair,
  ScreenContentFor,
  AnyScreenContent,
} from './screen-content';

/**
 * Base screen type from database (content is Json).
 */
export type ScreenRow = Tables<'screens'>;

/**
 * Screen with typed content based on screen_type.
 * This is the primary type used in the lesson player.
 */
export interface TypedScreen {
  id: string;
  lesson_id: string;
  screen_type: ScreenType;
  screen_order: number;
  content: AnyScreenContent;
  created_at: string;
}

/**
 * Type guard to check if screen is info type.
 */
export function isInfoScreen(screen: TypedScreen): screen is TypedScreen & { screen_type: 'info' } {
  return screen.screen_type === 'info';
}

/**
 * Type guard to check if screen is MCQ single type.
 */
export function isMCQSingleScreen(
  screen: TypedScreen
): screen is TypedScreen & { screen_type: 'multiple_choice_single' } {
  return screen.screen_type === 'multiple_choice_single';
}

/**
 * Type guard to check if screen is MCQ multi type.
 */
export function isMCQMultiScreen(
  screen: TypedScreen
): screen is TypedScreen & { screen_type: 'multiple_choice_multi' } {
  return screen.screen_type === 'multiple_choice_multi';
}

/**
 * Type guard to check if screen is ordering type.
 */
export function isOrderingScreen(
  screen: TypedScreen
): screen is TypedScreen & { screen_type: 'ordering' } {
  return screen.screen_type === 'ordering';
}

/**
 * Type guard to check if screen is matching type.
 */
export function isMatchingScreen(
  screen: TypedScreen
): screen is TypedScreen & { screen_type: 'matching' } {
  return screen.screen_type === 'matching';
}

const VALID_SCREEN_TYPES: ScreenType[] = [
  'info',
  'multiple_choice_single',
  'multiple_choice_multi',
  'ordering',
  'matching',
];

/**
 * Parse a raw screen row from the database into a typed screen.
 * Throws if required fields are missing or screen_type is invalid.
 */
export function parseScreen(row: ScreenRow): TypedScreen {
  // Validate required fields that may be null in DB schema
  if (!row.lesson_id) {
    throw new Error(`Screen ${row.id} has no lesson_id`);
  }
  if (!row.screen_type) {
    throw new Error(`Screen ${row.id} has no screen_type`);
  }
  if (!VALID_SCREEN_TYPES.includes(row.screen_type as ScreenType)) {
    throw new Error(`Invalid screen_type: ${row.screen_type}`);
  }

  return {
    id: row.id,
    lesson_id: row.lesson_id,
    screen_type: row.screen_type as ScreenType,
    screen_order: row.screen_order,
    content: row.content as unknown as AnyScreenContent,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}
