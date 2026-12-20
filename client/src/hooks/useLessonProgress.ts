/**
 * React Query hooks for lesson progress mutations
 */

import { useMutation } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Get client's local date in YYYY-MM-DD format.
 * Used for accurate active day tracking across timezones (FR-012).
 */
export function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface CompleteLessonParams {
  userId: string;
  lessonId: string;
  courseId: string;
  /** Client's local date (YYYY-MM-DD), captured at completion time so a mutation
   *  that resumes later (after reconnect/reload) still records the correct day. */
  localDate: string;
}

/**
 * Mutation to mark a lesson as completed.
 *
 * The actual behaviour (RPC call, optimistic update, rollback, invalidation, retry)
 * is registered once via `queryClient.setMutationDefaults` in `@/lib/queryClient`,
 * keyed by `queryKeys.mutations.completeLesson()`. This hook only attaches an observer
 * to that keyed mutation. Keeping the logic in the defaults is what lets a mutation
 * paused while offline resume — with a real `mutationFn` — after an app reload
 * (Offline-First Architecture, Constitution Principle III).
 */
export function useCompleteLesson() {
  return useMutation<void, Error, CompleteLessonParams>({
    mutationKey: queryKeys.mutations.completeLesson(),
  });
}
