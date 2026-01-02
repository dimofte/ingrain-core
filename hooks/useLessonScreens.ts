import { useQuery, useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchScreensForLesson } from '@/lib/api/lessons';
import { fetchEligibleMistakes } from '@/lib/api/exercise-mistakes';
import { injectReviewExercises, type ScreenWithReviewInfo } from '@/lib/lesson-utils';
import type { TypedScreen } from '@/types/screen';
import type { ExerciseMistake } from '@/types/exercise-mistakes';

/**
 * Hook to fetch screens for a lesson.
 * Returns screens sorted by screen_order with typed JSONB content.
 *
 * @param lessonId - The lesson ID to fetch screens for
 * @returns TanStack Query result with typed screens
 */
export function useLessonScreens(lessonId: string) {
  return useQuery<TypedScreen[]>({
    queryKey: queryKeys.screens.byLesson(lessonId),
    queryFn: () => fetchScreensForLesson(lessonId),
    enabled: !!lessonId,
    staleTime: Infinity, // Screens don't change during a session
  });
}

/**
 * Result of useLessonScreensWithReviews hook.
 */
export interface LessonScreensWithReviewsResult {
  /** Combined screens with review info */
  screens: ScreenWithReviewInfo[];
  /** Eligible mistakes that were injected */
  eligibleMistakes: ExerciseMistake[];
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  isError: boolean;
  /** Error object */
  error: Error | null;
}

/**
 * Hook to fetch screens with cross-lesson review exercises injected.
 * Fetches both lesson screens and eligible mistakes, then combines them.
 *
 * @param lessonId - The lesson ID to fetch screens for
 * @param userId - User ID (undefined disables mistake fetching)
 * @returns Combined screens with reviews injected at ~1/3 and ~2/3 positions
 */
export function useLessonScreensWithReviews(
  lessonId: string,
  userId: string | undefined
): LessonScreensWithReviewsResult {
  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.screens.byLesson(lessonId),
        queryFn: () => fetchScreensForLesson(lessonId),
        enabled: !!lessonId,
        staleTime: Infinity,
      },
      {
        queryKey: queryKeys.mistakes.eligible(userId ?? '', lessonId),
        queryFn: () =>
          fetchEligibleMistakes({
            userId: userId!,
            currentLessonId: lessonId,
            limit: 2,
          }),
        enabled: !!userId && !!lessonId,
        staleTime: Infinity,
      },
    ],
  });

  const [screensResult, mistakesResult] = results;
  const isLoading = results.some((r) => r.isPending);
  const isError = results.some((r) => r.isError);
  const errorResult = results.find((r) => r.error);

  const originalScreens = (screensResult.data as TypedScreen[] | undefined) ?? [];
  const eligibleMistakes = (mistakesResult.data?.mistakes as ExerciseMistake[] | undefined) ?? [];

  // Inject reviews into screen flow
  const screens =
    originalScreens.length > 0 ? injectReviewExercises(originalScreens, eligibleMistakes) : [];

  return {
    screens,
    eligibleMistakes,
    isLoading,
    isError,
    error: (errorResult?.error as Error | null) ?? null,
  };
}
