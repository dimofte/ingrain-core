import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchCurrentTopic } from '@/lib/api/topics';
import { useUserStore } from '@/stores/useUserStore';
import type { Topic } from '@/types';

/**
 * Hook: useCurrentTopic
 * Fetches current topic for dashboard display.
 *
 * Query Key: queryKeys.topics.current(courseId, userId)
 *
 * @param courseId - Course UUID
 * @returns Topic | null | undefined
 */
export function useCurrentTopic(courseId: string) {
  const userId = useUserStore((s) => s.user?.id);

  return useQuery<Topic | null>({
    queryKey: queryKeys.topics.current(courseId, userId),
    queryFn: async () => {
      if (!userId) {
        throw new Error('No authenticated user');
      }
      return fetchCurrentTopic(userId, courseId);
    },
    enabled: !!courseId && !!userId,
    staleTime: Infinity,
  });
}
