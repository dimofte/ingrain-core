/**
 * Dashboard API Contract
 *
 * Defines the data fetching contract for the Dashboard screen
 * Used by: useDashboard hook, DashboardScreen component
 */

import type { DashboardData, DashboardStats, Lesson, PracticeItem, DataError } from './types';

// ============================================================================
// Dashboard Data Fetching Contract
// ============================================================================

/**
 * Fetches dashboard data for the current user
 *
 * This is the primary data contract for the useDashboard hook
 * Combines data from three sources:
 * 1. Current lesson (next incomplete, or last if all complete)
 * 2. Current practice item (where is_current = true)
 * 3. Dashboard stats (streak + completion %)
 *
 * @param userId - Authenticated user ID
 * @param courseId - Active course ID (defaults to Active Listening course in MVP)
 * @returns Promise<DashboardData> - Combined dashboard data
 * @throws DataError - If fetch fails or user unauthorized
 */
export async function fetchDashboardData(userId: string, courseId: string): Promise<DashboardData> {
  // Implementation will be in /hooks/useDashboard.ts
  // This is the contract that implementation must satisfy
  throw new Error('Not implemented');
}

/**
 * Sub-fetcher: Get current lesson for user
 *
 * Current lesson is:
 * - First incomplete lesson (by sequence_order), OR
 * - Last lesson in course if all completed
 *
 * @param userId - Authenticated user ID
 * @param courseId - Course to find current lesson in
 * @returns Promise<Lesson | null> - Current lesson or null if course empty
 */
export async function fetchCurrentLesson(userId: string, courseId: string): Promise<Lesson | null> {
  throw new Error('Not implemented');
}

/**
 * Sub-fetcher: Get current practice item for user
 *
 * Current practice is:
 * - Practice item where is_current = true, OR
 * - null if no current practice exists
 *
 * @param userId - Authenticated user ID
 * @returns Promise<PracticeItem | null> - Current practice or null
 */
export async function fetchCurrentPractice(userId: string): Promise<PracticeItem | null> {
  throw new Error('Not implemented');
}

/**
 * Sub-fetcher: Get dashboard statistics for user
 *
 * Computes:
 * - Streak days from user_streaks table
 * - Completion % from user_progress vs total lessons in course
 *
 * @param userId - Authenticated user ID
 * @param courseId - Course to calculate completion for
 * @returns Promise<DashboardStats> - Computed statistics
 */
export async function fetchDashboardStats(
  userId: string,
  courseId: string
): Promise<DashboardStats> {
  throw new Error('Not implemented');
}

// ============================================================================
// Dashboard Hook Response Contract
// ============================================================================

/**
 * Return type of useDashboard hook
 *
 * Uses TanStack Query's useQueries for parallel fetching
 * Combines results from three queries into single response
 */
export type UseDashboardResult = {
  /** Combined dashboard data (lesson, practice, stats) */
  data: DashboardData | undefined;

  /** True if any query is pending */
  isPending: boolean;

  /** True if any query has error */
  isError: boolean;

  /** Error from failed query (first error encountered) */
  error: DataError | null;

  /** Refetch all dashboard data */
  refetch: () => void;
};

// ============================================================================
// Supabase Query Examples
// ============================================================================

/**
 * Example SQL query for fetching current lesson
 *
 * Finds first incomplete lesson by sequence order, or last lesson if all complete
 */
export const CURRENT_LESSON_QUERY = `
WITH user_completed AS (
  SELECT lesson_id
  FROM user_progress
  WHERE user_id = $1
)
SELECT l.*
FROM lessons l
WHERE l.course_id = $2
  AND l.id NOT IN (SELECT lesson_id FROM user_completed)
ORDER BY l.sequence_order ASC
LIMIT 1;

-- If above returns no rows, all lessons complete, fallback to:
SELECT l.*
FROM lessons l
WHERE l.course_id = $2
ORDER BY l.sequence_order DESC
LIMIT 1;
` as const;

/**
 * Example SQL query for fetching dashboard stats
 *
 * Uses LEFT JOINs to handle missing streak/progress data gracefully
 */
export const DASHBOARD_STATS_QUERY = `
WITH course_stats AS (
  SELECT
    COUNT(*) FILTER (WHERE up.id IS NOT NULL) AS completed_count,
    COUNT(*) AS total_count
  FROM lessons l
  LEFT JOIN user_progress up ON l.id = up.lesson_id AND up.user_id = $1
  WHERE l.course_id = $2
)
SELECT
  COALESCE(us.streak_days, 0) AS streak_days,
  CASE
    WHEN cs.total_count = 0 THEN 0
    ELSE ROUND((cs.completed_count::DECIMAL / cs.total_count) * 100)
  END AS completion_percentage
FROM course_stats cs
LEFT JOIN user_streaks us ON us.user_id = $1;
` as const;

/**
 * Example SQL query for fetching current practice item
 *
 * Finds practice item where is_current = true
 */
export const CURRENT_PRACTICE_QUERY = `
SELECT *
FROM practice_items
WHERE user_id = $1
  AND is_current = true
LIMIT 1;
` as const;

// ============================================================================
// TanStack Query Configuration
// ============================================================================

/**
 * Recommended TanStack Query options for dashboard queries
 */
export const DASHBOARD_QUERY_OPTIONS = {
  /** Refetch dashboard data when window regains focus */
  refetchOnWindowFocus: true,

  /** Dashboard data considered fresh for 5 minutes */
  staleTime: 5 * 60 * 1000, // 5 minutes

  /** Keep dashboard data in cache for 10 minutes after unmount */
  gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime in v4)

  /** Retry failed queries up to 2 times */
  retry: 2,

  /** Use exponential backoff for retries */
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
} as const;

// ============================================================================
// Cache Invalidation Contract
// ============================================================================

/**
 * Query keys that should be invalidated when dashboard data changes
 *
 * Use with queryClient.invalidateQueries() after mutations that affect:
 * - Lesson completion (user_progress changes)
 * - Practice item updates (practice_items changes)
 * - Streak updates (user_streaks changes)
 */
export const DASHBOARD_INVALIDATION_KEYS = [
  'dashboard',
  'progress',
  'lessons',
  'practice',
] as const;

/**
 * Example: Invalidate dashboard after marking lesson complete
 *
 * ```typescript
 * import { queryKeys } from '@/lib/queryKeys'
 * import { queryClient } from '@/lib/queryClient'
 *
 * // After lesson completion mutation:
 * await queryClient.invalidateQueries({
 *   queryKey: queryKeys.dashboard.overview(userId)
 * })
 * await queryClient.invalidateQueries({
 *   queryKey: queryKeys.progress.stats(userId)
 * })
 * ```
 */
