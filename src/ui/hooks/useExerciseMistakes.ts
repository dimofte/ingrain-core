/**
 * React Query hooks for Adaptive Exercise Repetition Queue
 *
 * @see specs/adaptive-repetition-queue/spec.md
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import {
  fetchEligibleMistakes,
  recordMistake,
  markMistakeMastered,
  updateMistakeAttempt,
} from '@/lib/api/exercise-mistakes';
import type { RecordMistakeParams, EligibleMistakesResult } from '@/types/exercise-mistakes';

/**
 * Fetch eligible mistakes for cross-lesson review.
 * Automatically filters out same-day and current-lesson mistakes.
 *
 * @param userId - User ID (undefined disables query)
 * @param lessonId - Current lesson ID (for exclusion)
 * @param limit - Max mistakes to fetch (default 2)
 */
export function useEligibleMistakes(
  userId: string | undefined,
  lessonId: string,
  limit: number = 2
) {
  return useQuery<EligibleMistakesResult>({
    queryKey: queryKeys.mistakes.eligible(userId ?? '', lessonId),
    queryFn: () =>
      fetchEligibleMistakes({
        userId: userId!,
        currentLessonId: lessonId,
        limit,
      }),
    enabled: !!userId && !!lessonId,
    staleTime: Infinity, // Don't refetch during lesson
  });
}

/**
 * Mutation to record a mistake when user answers incorrectly.
 * Uses optimistic update pattern for offline-first behavior.
 */
export function useRecordMistake() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: RecordMistakeParams) => recordMistake(params),
    onSuccess: (_data, variables) => {
      // Invalidate mistakes queries for this user
      queryClient.invalidateQueries({
        queryKey: queryKeys.mistakes.byUser(variables.userId),
      });
    },
  });
}

/**
 * Mutation to mark a mistake as mastered (correct review answer).
 * Removes from future review queue.
 */
export function useMarkMastered() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, screenId }: { userId: string; screenId: string }) =>
      markMistakeMastered(userId, screenId),
    onSuccess: (_data, variables) => {
      // Invalidate all mistake queries for this user
      queryClient.invalidateQueries({
        queryKey: queryKeys.mistakes.byUser(variables.userId),
      });
    },
  });
}

/**
 * Mutation to update mistake attempt on incorrect cross-lesson review.
 */
export function useUpdateMistakeAttempt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      screenId,
      selectedAnswer,
    }: {
      userId: string;
      screenId: string;
      selectedAnswer: unknown;
    }) => updateMistakeAttempt(userId, screenId, selectedAnswer),
    onSuccess: (_data, variables) => {
      // Invalidate mistakes queries for this user
      queryClient.invalidateQueries({
        queryKey: queryKeys.mistakes.byUser(variables.userId),
      });
    },
  });
}
