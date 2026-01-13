import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchCourseStructure } from '@/lib/api/topics';
import { useAuthStore } from '@/stores/useAuthStore';
import type { SectionWithTopics } from '@/types/section';

// Re-export progress calculation utilities for convenience
export {
  calculateCourseProgressPercent as calculateCourseProgress,
  calculateCurrentSectionProgress,
  calculateSectionProgress,
  calculateTopicProgress,
} from '@/lib/utils/progressCalculations';

/**
 * Hook: useCourseStructure
 * Fetches full course hierarchy with computed statuses.
 *
 * Query Key: queryKeys.courses.structure(courseId, userId)
 *
 * @param courseId - Course UUID
 * @returns Query result with SectionWithTopics[] data
 */
export function useCourseStructure(courseId: string) {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery<SectionWithTopics[]>({
    queryKey: queryKeys.courses.structure(courseId, userId),
    queryFn: async () => {
      if (!userId) {
        throw new Error('No authenticated user');
      }
      return fetchCourseStructure(courseId, userId);
    },
    enabled: !!courseId && !!userId,
    staleTime: Infinity,
  });
}
