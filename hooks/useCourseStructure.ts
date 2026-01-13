import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchCourseStructure } from '@/lib/api/topics';
import { useAuthStore } from '@/stores/useAuthStore';
import type { SectionWithTopics } from '@/types/section';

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

/**
 * Calculate overall course progress percentage from course structure.
 * @param sections - Array of SectionWithTopics
 * @returns Progress percentage (0-100)
 */
export function calculateCourseProgress(sections: SectionWithTopics[]): number {
  if (!sections.length) return 0;

  let completedLessons = 0;
  let totalLessons = 0;

  for (const section of sections) {
    for (const topic of section.topics) {
      for (const lesson of topic.lessons) {
        totalLessons++;
        if (lesson.status === 'complete') {
          completedLessons++;
        }
      }
    }
  }

  if (totalLessons === 0) return 0;
  return Math.round((completedLessons / totalLessons) * 100);
}

/**
 * Calculate progress within the current section (for gradient display).
 * @param sections - Array of SectionWithTopics
 * @returns Progress fraction (0-1) within the current section
 */
export function calculateCurrentSectionProgress(sections: SectionWithTopics[]): number {
  const currentSection = sections.find((s) => s.status === 'current');
  if (!currentSection) return 0;

  let completedTopics = 0;
  let totalTopics = currentSection.topics.length;

  for (const topic of currentSection.topics) {
    if (topic.status === 'completed') {
      completedTopics++;
    } else if (topic.status === 'active') {
      // Add partial progress for active topic
      const completedLessons = topic.lessons.filter((l) => l.status === 'complete').length;
      const totalLessons = topic.lessons.length;
      if (totalLessons > 0) {
        completedTopics += completedLessons / totalLessons;
      }
    }
  }

  if (totalTopics === 0) return 0;
  return completedTopics / totalTopics;
}
