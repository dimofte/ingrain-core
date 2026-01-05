/**
 * API functions for Adaptive Exercise Repetition Queue
 *
 * @see specs/adaptive-repetition-queue/spec.md
 * @see specs/adaptive-repetition-queue/data-model.md
 */

import { supabase } from '@/lib/supabase';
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
  const { error } = await supabase.from('user_exercise_mistakes').upsert(
    {
      user_id: params.userId,
      screen_id: params.screenId,
      lesson_id: params.lessonId,
      selected_answer: params.selectedAnswer,
      is_last_correct: false,
      // attempted_at and created_at set by database triggers (server-side timestamps)
    },
    {
      onConflict: 'user_id,screen_id',
      ignoreDuplicates: false,
    }
  );

  if (error) throw error;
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

  // JOIN with screens table to get fresh screen_type and content
  const { data, error, count } = await supabase
    .from('user_exercise_mistakes')
    .select('*, screens!inner(screen_type, content)', { count: 'exact' })
    .eq('user_id', params.userId)
    .eq('is_last_correct', false)
    .neq('lesson_id', params.currentLessonId) // Not from current lesson
    .lt('created_at', getYesterdayStartUTC()) // 2-day buffer (see TIMEZONE NOTE above)
    .order('created_at', { ascending: true }) // FIFO
    .limit(limit);

  if (error) throw error;

  // Transform joined data to flat structure expected by parseMistakeWithScreen
  const rows: MistakeWithScreenRow[] = (data ?? []).map((row) => {
    // Supabase returns joined data as nested object
    const screens = row.screens as { screen_type: string; content: unknown } | null;
    return {
      ...row,
      screen_type: screens?.screen_type ?? 'multiple_choice_single',
      content: screens?.content ?? {},
      screens: undefined, // Remove nested object
    } as MistakeWithScreenRow;
  });

  return {
    mistakes: rows.map(parseMistakeWithScreen),
    hasMore: (count ?? 0) > limit,
  };
}

/**
 * Mark a mistake as mastered (correct answer on review).
 * Sets is_last_correct = true so it won't appear in future reviews.
 *
 * @param userId - User ID
 * @param screenId - Screen ID to mark mastered
 */
export async function markMistakeMastered(userId: string, screenId: string): Promise<void> {
  const { error } = await supabase
    .from('user_exercise_mistakes')
    .update({
      is_last_correct: true,
      // attempted_at set by database trigger
    })
    .eq('user_id', userId)
    .eq('screen_id', screenId);

  if (error) throw error;
}

/**
 * Update mistake attempt on incorrect cross-lesson review.
 * Updates selected_answer; attempted_at is set by database trigger.
 *
 * @param userId - User ID
 * @param screenId - Screen ID
 * @param selectedAnswer - User's answer for this attempt
 */
export async function updateMistakeAttempt(
  userId: string,
  screenId: string,
  selectedAnswer: unknown
): Promise<void> {
  const { error } = await supabase
    .from('user_exercise_mistakes')
    .update({
      selected_answer: selectedAnswer,
      // attempted_at set by database trigger
      // is_last_correct remains false
    })
    .eq('user_id', userId)
    .eq('screen_id', screenId);

  if (error) throw error;
}
