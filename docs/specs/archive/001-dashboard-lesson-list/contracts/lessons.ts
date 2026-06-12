/**
 * Lesson List API Contract
 *
 * Defines the data fetching contract for the Lesson List screen
 * Used by: useLessonList hook, LessonListScreen component
 */

import type {
  LessonListData,
  LessonWithStatus,
  LessonStatus,
  Lesson,
  UserProgress,
  DataError,
} from './types';

// ============================================================================
// Lesson List Data Fetching Contract
// ============================================================================

/**
 * Fetches lesson list with computed status for current user
 *
 * This is the primary data contract for the useLessonList hook
 * Combines lessons from database with user progress to compute status
 *
 * Status logic:
 * - "completed": user_progress record exists for this lesson
 * - "up-next": first lesson (by sequence_order) without user_progress
 * - "locked": all lessons after "up-next"
 *
 * @param userId - Authenticated user ID
 * @param courseId - Course to fetch lessons for
 * @returns Promise<LessonListData> - Array of lessons with status
 * @throws DataError - If fetch fails or user unauthorized
 */
export async function fetchLessonListWithProgress(
  userId: string,
  courseId: string
): Promise<LessonListData> {
  // Implementation will be in /hooks/useLessonList.ts
  // This is the contract that implementation must satisfy
  throw new Error('Not implemented');
}

/**
 * Sub-fetcher: Get all lessons for a course
 *
 * Returns lessons ordered by sequence_order ASC
 * No filtering - returns all lessons regardless of user progress
 *
 * @param courseId - Course to fetch lessons for
 * @returns Promise<Lesson[]> - All lessons in sequence order
 */
export async function fetchLessons(courseId: string): Promise<Lesson[]> {
  throw new Error('Not implemented');
}

/**
 * Sub-fetcher: Get user progress for all lessons in course
 *
 * Returns user_progress records for lessons user has completed
 * Used to compute lesson status (completed vs incomplete)
 *
 * @param userId - Authenticated user ID
 * @param courseId - Course to get progress for
 * @returns Promise<UserProgress[]> - Progress records for user
 */
export async function fetchUserProgress(userId: string, courseId: string): Promise<UserProgress[]> {
  throw new Error('Not implemented');
}

/**
 * Compute lesson status from progress data
 *
 * Pure function - no side effects, no database access
 * Can be unit tested independently
 *
 * @param lessons - All lessons in course (ordered by sequence_order)
 * @param completedLessonIds - Set of lesson IDs user has completed
 * @returns LessonWithStatus[] - Lessons with computed status
 */
export function computeLessonStatus(
  lessons: Lesson[],
  completedLessonIds: Set<string>
): LessonWithStatus[] {
  let foundUpNext = false;

  return lessons.map((lesson) => {
    const isCompleted = completedLessonIds.has(lesson.id);
    const isUpNext = !isCompleted && !foundUpNext;

    if (isUpNext) {
      foundUpNext = true;
    }

    const status: LessonStatus = isCompleted ? 'completed' : isUpNext ? 'up-next' : 'locked';

    return {
      ...lesson,
      status,
    };
  });
}

// ============================================================================
// Lesson List Hook Response Contract
// ============================================================================

/**
 * Return type of useLessonList hook
 *
 * Uses TanStack Query's useQuery with combined data transformation
 */
export type UseLessonListResult = {
  /** Array of lessons with computed status */
  data: LessonListData | undefined;

  /** True if query is pending */
  isPending: boolean;

  /** True if query has error */
  isError: boolean;

  /** Error from failed query */
  error: DataError | null;

  /** Refetch lesson list data */
  refetch: () => void;
};

// ============================================================================
// Supabase Query Examples
// ============================================================================

/**
 * Example SQL query for fetching lessons with progress in single query
 *
 * Uses LEFT JOIN to combine lessons and user_progress
 * Status computed in application layer (not SQL)
 */
export const LESSONS_WITH_PROGRESS_QUERY = `
SELECT
  l.*,
  up.id AS progress_id,
  up.completed_at
FROM lessons l
LEFT JOIN user_progress up ON l.id = up.lesson_id AND up.user_id = $1
WHERE l.course_id = $2
ORDER BY l.sequence_order ASC;
` as const;

/**
 * Alternative: Two separate queries (used in current implementation)
 *
 * Fetches lessons and progress separately, combines in application layer
 * Advantage: Can cache lessons independently (immutable data)
 */
export const LESSONS_QUERY = `
SELECT *
FROM lessons
WHERE course_id = $1
ORDER BY sequence_order ASC;
` as const;

export const USER_PROGRESS_QUERY = `
SELECT lesson_id, completed_at
FROM user_progress
WHERE user_id = $1
  AND lesson_id IN (
    SELECT id FROM lessons WHERE course_id = $2
  );
` as const;

// ============================================================================
// TanStack Query Configuration
// ============================================================================

/**
 * Recommended TanStack Query options for lesson list queries
 */
export const LESSON_LIST_QUERY_OPTIONS = {
  /** Lesson content is immutable - never refetch automatically */
  refetchOnWindowFocus: false,

  /** Lesson data stays fresh indefinitely (immutable) */
  staleTime: Infinity,

  /** Keep lesson data in cache for 30 minutes */
  gcTime: 30 * 60 * 1000, // 30 minutes

  /** Retry failed queries up to 3 times */
  retry: 3,

  /** Use exponential backoff for retries */
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
} as const;

// ============================================================================
// Lesson Navigation Contract
// ============================================================================

/**
 * Navigation targets from lesson list
 *
 * When user clicks START or REVIEW button on lesson card:
 * - Navigate to: /lessons/[lessonId]
 * - Lesson content screen must have back button to return to lesson list
 */
export type LessonNavigationTarget = {
  /** Route path to navigate to */
  path: `/lessons/${string}`;

  /** Lesson ID being navigated to */
  lessonId: string;

  /** Action type (start new lesson or review completed) */
  action: 'start' | 'review';
};

/**
 * Helper: Build navigation target from lesson
 *
 * @param lesson - Lesson to navigate to
 * @returns LessonNavigationTarget - Navigation path and metadata
 */
export function buildLessonNavigationTarget(lesson: LessonWithStatus): LessonNavigationTarget {
  return {
    path: `/lessons/${lesson.id}`,
    lessonId: lesson.id,
    action: lesson.status === 'completed' ? 'review' : 'start',
  };
}

// ============================================================================
// Card Expansion State Contract
// ============================================================================

/**
 * Card expansion state managed by LessonListScreen
 *
 * Only one card can be expanded at a time
 * Clicking a card expands it and collapses any previously expanded card
 * Clicking expanded card outside CTA button does NOT collapse it
 */
export type CardExpansionState = {
  /** ID of currently expanded lesson, or null if none expanded */
  expandedLessonId: string | null;

  /** Expand a specific lesson card */
  expandLesson: (lessonId: string) => void;

  /** Collapse currently expanded card */
  collapseLesson: () => void;

  /** Check if specific lesson is expanded */
  isExpanded: (lessonId: string) => boolean;
};

/**
 * Hook for managing card expansion state
 *
 * Usage in LessonListScreen:
 * ```typescript
 * const { expandedLessonId, expandLesson, isExpanded } = useCardExpansion()
 *
 * <LessonCard
 *   lesson={lesson}
 *   isExpanded={isExpanded(lesson.id)}
 *   onExpand={() => expandLesson(lesson.id)}
 * />
 * ```
 */
export function useCardExpansion(): CardExpansionState {
  // Implementation will use useState in LessonListScreen
  // This is the contract that implementation must satisfy
  throw new Error('Not implemented');
}

// ============================================================================
// Cache Invalidation Contract
// ============================================================================

/**
 * Query keys that should be invalidated when lesson data changes
 *
 * Lesson list should be invalidated when:
 * - User completes a lesson (user_progress changes)
 * - User starts a new lesson (affects "up-next" status)
 */
export const LESSON_LIST_INVALIDATION_KEYS = ['lessons', 'progress'] as const;

/**
 * Example: Invalidate lesson list after marking lesson complete
 *
 * ```typescript
 * import { queryKeys } from '@/lib/queryKeys'
 * import { queryClient } from '@/lib/queryClient'
 *
 * // After lesson completion mutation:
 * await queryClient.invalidateQueries({
 *   queryKey: queryKeys.lessons.listWithProgress(courseId, userId)
 * })
 * ```
 */

// ============================================================================
// Edge Cases Handled
// ============================================================================

/**
 * Edge case: All lessons completed
 *
 * When user has completed all lessons in course:
 * - All lessons show status "completed"
 * - No lesson has status "up-next"
 * - All lessons show "REVIEW" button when clicked
 *
 * This is handled by computeLessonStatus() logic:
 * - foundUpNext flag never gets set to true
 * - All incomplete lessons default to "locked"
 * - But if all are completed, none are incomplete, so none are "locked"
 */

/**
 * Edge case: No lessons in course
 *
 * When course has no lessons:
 * - fetchLessons() returns empty array
 * - useLessonList returns empty array
 * - LessonListScreen shows EmptyState component
 *
 * Query still succeeds (no error thrown)
 */

/**
 * Edge case: User has no progress
 *
 * When user is brand new (no user_progress records):
 * - fetchUserProgress() returns empty array
 * - completedLessonIds is empty Set
 * - First lesson (by sequence_order) becomes "up-next"
 * - All other lessons are "locked"
 */
