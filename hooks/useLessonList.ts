import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchLessonProgress, fetchLessonsForCourse } from '@/lib/api/lessons';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Lesson, LessonListData, LessonWithStatus, LessonStatus } from '@/types/lesson';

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

export function useLessonList(courseId: string) {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery<LessonListData>({
    queryKey: queryKeys.lessons.listWithProgress(courseId, userId),
    queryFn: async () => {
      if (!userId) {
        throw new Error('No authenticated user');
      }

      const lessons = await fetchLessonsForCourse(courseId);
      const progress = await fetchLessonProgress(
        userId,
        lessons.map((lesson) => lesson.id)
      );

      const completedIds = new Set(
        progress.filter((record) => record.is_completed).map((record) => record.lesson_id)
      );

      return computeLessonStatus(lessons, completedIds);
    },
    enabled: !!courseId && !!userId,
    staleTime: Infinity,
  });
}
