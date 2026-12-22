/**
 * API functions for Adaptive Exercise Repetition Queue
 *
 * @see specs/adaptive-repetition-queue/spec.md
 * @see specs/adaptive-repetition-queue/data-model.md
 */

import { apiFetch } from '@/lib/api/http';
import type {
  MistakeWithScreenRow,
  EligibleMistakesQuery,
  EligibleMistakesResult,
  RecordMistakeParams,
} from '@/types/exercise-mistakes';
import { parseMistakeWithScreen } from '@/types/exercise-mistakes';

/**
 * Get the start of yesterday (UTC midnight) in ISO format.
 * Used for 2-day exclusion filter to ensure mistakes aren't reviewed too soon.
 *
 * TIMEZONE NOTE: We use a 2-day buffer (mistakes must be older than yesterday UTC)
 * instead of a 1-day buffer because:
 * - created_at timestamps use server UTC time
 * - Active day tracking uses client's local date for accuracy
 * - This inconsistency means a 1-day buffer could show mistakes "same day" for
 *   users in extreme timezones (e.g., UTC+12 user makes mistake at 11pm their time,
 *   starts lesson at 1am next day - both are same UTC day)
 * - The 2-day buffer ensures mistakes won't appear until the day after tomorrow
 *   from the user's perspective, which is acceptable UX.
 */
function getYesterdayStartUTC(): string {
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  yesterday.setUTCHours(0, 0, 0, 0);
  return yesterday.toISOString();
}

/**
 * Record a mistake when user answers incorrectly.
 * Uses upsert pattern - updates existing record or creates new one.
 *
 * Note: screen_type and content are NOT stored - they're fetched fresh
 * from the screens table during review (in case exercises are updated).
 *
 * @param params - Mistake parameters (without content snapshot)
 */
export async function recordMistake(params: RecordMistakeParams): Promise<void> {
  await apiFetch<void>(`/v1/me/mistakes/${params.screenId}`, {
    method: 'PUT',
    body: { lessonId: params.lessonId, selectedAnswer: params.selectedAnswer },
  });
}

/**
 * Fetch eligible mistakes for cross-lesson review.
 * JOINs with screens table to get fresh screen_type and content.
 *
 * Filters:
 * - is_last_correct = false (not yet mastered)
 * - lesson_id != currentLessonId (not from current lesson)
 * - created_at < yesterday start UTC (2-day buffer - see getYesterdayStartUTC)
 *
 * Orders by created_at ASC (FIFO - oldest first)
 *
 * @param params - Query parameters
 * @returns Eligible mistakes with fresh screen data, and hasMore flag
 */
export async function fetchEligibleMistakes(
  params: EligibleMistakesQuery
): Promise<EligibleMistakesResult> {
  const limit = params.limit ?? 2;

  // Server joins screens to get fresh screen_type and content; total in X-Total-Count
  const { data, headers } = await apiFetch<Record<string, unknown>[]>('/v1/me/mistakes/eligible', {
    query: {
      excludeLessonId: params.currentLessonId,
      before: getYesterdayStartUTC(), // 2-day buffer (see TIMEZONE NOTE above)
      limit,
    },
  });
  const count = Number(headers.get('X-Total-Count') ?? 0);

  // Transform joined data to flat structure expected by parseMistakeWithScreen
  const rows: MistakeWithScreenRow[] = (data ?? []).map((row) => {
    // The API returns the joined screen as a nested object
    const screens = row.screens as { screen_type: string; content: unknown } | null;
    return {
      ...row,
      screen_type: screens?.screen_type ?? 'multiple_choice_single',
      content: screens?.content ?? {},
      screens: undefined, // Remove nested object
    } as unknown as MistakeWithScreenRow;
  });

  return {
    mistakes: rows.map(parseMistakeWithScreen),
    hasMore: (Number.isFinite(count) ? count : 0) > limit,
  };
}

/**
 * Mark a mistake as mastered (correct answer on review).
 * Sets is_last_correct = true so it won't appear in future reviews.
 *
 * @param userId - User ID
 * @param screenId - Screen ID to mark mastered
 */
export async function markMistakeMastered(_userId: string, screenId: string): Promise<void> {
  await apiFetch<void>(`/v1/me/mistakes/${screenId}/mastered`, { method: 'POST' });
}

/**
 * Update mistake attempt on incorrect cross-lesson review.
 * Updates selected_answer; the server sets attempted_at.
 *
 * @param userId - User ID
 * @param screenId - Screen ID
 * @param selectedAnswer - User's answer for this attempt
 */
export async function updateMistakeAttempt(
  _userId: string,
  screenId: string,
  selectedAnswer: unknown
): Promise<void> {
  await apiFetch<void>(`/v1/me/mistakes/${screenId}`, {
    method: 'PATCH',
    body: { selectedAnswer },
  });
}
