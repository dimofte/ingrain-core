import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchLessonsForCourse } from '@/lib/api/lessons';
import { fetchUserCourseProgress } from '@/lib/api/progress';
import { useAuthStore } from '@/stores/useAuthStore';
import type {
  Lesson,
  LegacyLessonListData,
  LegacyLessonWithStatus,
  LegacyLessonStatus,
} from '@/types/lesson';

/**
 * Compute lesson statuses based on current_lesson_id from user_course_progress.
 * - Lessons before current_lesson_id (by course order) are 'completed'
 * - The lesson at current_lesson_id is 'up-next'
 * - Lessons after are 'locked'
 * - If currentLessonId is null and isCourseCompleted is true, all are 'completed'
 * - If currentLessonId is null and isCourseCompleted is false, first lesson is 'up-next'
 */
export function computeLessonStatus(
  lessons: Lesson[],
  currentLessonId: string | null,
  isCourseCompleted: boolean
): LegacyLessonWithStatus[] {
  // If course is completed, all lessons are completed
  if (isCourseCompleted) {
    return lessons.map((lesson) => ({ ...lesson, status: 'completed' as LegacyLessonStatus }));
  }

  // Find the index of the current lesson (up-next)
  // If currentLessonId is not found (data inconsistency), default to first lesson
  const foundIndex = currentLessonId
    ? lessons.findIndex((lesson) => lesson.id === currentLessonId)
    : -1;
  const currentIndex = foundIndex >= 0 ? foundIndex : 0;

  return lessons.map((lesson, index) => {
    let status: LegacyLessonStatus;

    if (index < currentIndex) {
      status = 'completed';
    } else if (index === currentIndex) {
      status = 'up-next';
    } else {
      status = 'locked';
    }

    return { ...lesson, status };
  });
}

export function useLessonList(courseId: string) {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery<LegacyLessonListData>({
    queryKey: queryKeys.lessons.listWithProgress(courseId, userId),
    queryFn: async () => {
      if (!userId) {
        throw new Error('No authenticated user');
      }

      const [lessons, courseProgress] = await Promise.all([
        fetchLessonsForCourse(courseId),
        fetchUserCourseProgress(userId, courseId),
      ]);

      const currentLessonId = courseProgress?.current_lesson_id ?? null;
      const isCourseCompleted = !!courseProgress?.completed_at;

      return computeLessonStatus(lessons, currentLessonId, isCourseCompleted);
    },
    enabled: !!courseId && !!userId,
    staleTime: Infinity,
  });
}
