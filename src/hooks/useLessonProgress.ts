/**
 * React Query hooks for lesson progress mutations
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { completeLesson } from '@/lib/api/lessons';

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
}

/**
 * Mutation to mark a lesson as completed.
 * Persists to database and updates active day count.
 */
export function useCompleteLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, lessonId }: CompleteLessonParams) =>
      completeLesson(userId, lessonId, getLocalDateString()),
    onSuccess: (_data, variables) => {
      // Invalidate queries that depend on lesson completion
      queryClient.invalidateQueries({
        queryKey: queryKeys.progress.user(variables.userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.progress.isFirstTime(variables.userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.progress.activeDays(variables.userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.lessons.listWithProgress(variables.courseId, variables.userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.lessons.current(variables.courseId, variables.userId),
      });
      // Invalidate course structure for topic hierarchy updates
      queryClient.invalidateQueries({
        queryKey: queryKeys.courses.structure(variables.courseId, variables.userId),
      });
      // Invalidate current topic
      queryClient.invalidateQueries({
        queryKey: queryKeys.topics.current(variables.courseId, variables.userId),
      });
    },
  });
}
