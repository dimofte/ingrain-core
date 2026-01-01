import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchScreensForLesson } from '@/lib/api/lessons';
import type { TypedScreen } from '@/types/screen';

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
