import { apiFetch } from '@/lib/api/http';
import { fetchLessonsForCourse } from '@/lib/api/lessons';
import type { DashboardStats } from '@/types/dashboard';
import type { Lesson } from '@/types/lesson';

type UserCourseProgressRow = {
  current_lesson_id: string | null;
  current_topic_id: string | null;
  current_section_id: string | null;
  completed_at: string | null;
};

export async function fetchUserCourseProgress(
  _userId: string,
  courseId: string
): Promise<UserCourseProgressRow | null> {
  const { data } = await apiFetch<UserCourseProgressRow[]>('/v1/me/course-progress', {
    query: { courseId },
  });

  return data?.[0] ?? null;
}

/**
 * Update the user's current topic position.
 * Called when a topic is completed to advance to the next topic.
 */
export async function updateCurrentTopic(
  _userId: string,
  courseId: string,
  topicId: string,
  sectionId: string
): Promise<void> {
  await apiFetch<void>('/v1/me/course-progress/current-topic', {
    method: 'PUT',
    body: { courseId, topicId, sectionId },
  });
}

export async function fetchCurrentLesson(userId: string, courseId: string): Promise<Lesson | null> {
  const courseProgress = await fetchUserCourseProgress(userId, courseId);

  const currentLessonId = courseProgress?.current_lesson_id;
  if (currentLessonId) {
    const { data } = await apiFetch<Lesson[]>('/v1/lessons', { query: { id: currentLessonId } });

    const lesson = data?.[0] ?? null;
    if (lesson) {
      return lesson;
    }
  }

  const lessons = await fetchLessonsForCourse(courseId);
  if (!lessons.length) {
    return null;
  }

  const isCourseCompleted = !!courseProgress?.completed_at;
  return (isCourseCompleted ? lessons[lessons.length - 1] : lessons[0]) ?? null;
}

export async function fetchDashboardStats(
  userId: string,
  courseId: string
): Promise<DashboardStats> {
  const [lessons, streak, courseProgress] = await Promise.all([
    fetchLessonsForCourse(courseId),
    apiFetch<{ current_streak: number }[]>('/v1/me/streak'),
    fetchUserCourseProgress(userId, courseId),
  ]);

  const completionPercentage = (() => {
    if (!lessons.length) {
      return 0;
    }

    if (courseProgress?.completed_at) {
      return 100;
    }

    const currentLessonId = courseProgress?.current_lesson_id;
    if (!currentLessonId) {
      return 0;
    }

    const currentIndex = lessons.findIndex((lesson) => lesson.id === currentLessonId);
    const completedCount = currentIndex > 0 ? currentIndex : 0;
    return Math.round((completedCount / lessons.length) * 100);
  })();

  return {
    streakDays: streak.data?.[0]?.current_streak ?? 0,
    completionPercentage,
  };
}

export async function fetchIsFirstTimeUser(_userId: string): Promise<boolean> {
  // Check if user has any course progress entry (created on first lesson completion)
  const { data } = await apiFetch<unknown[]>('/v1/me/course-progress');

  return !data || data.length === 0;
}

/**
 * Ids of the lessons the user first completed on `localDate` (their own YYYY-MM-DD).
 *
 * `complete_lesson` only writes `completed_at` on the *first* completion, so replaying
 * an old lesson never lands here — re-reading a primer costs the user nothing against
 * the daily pacing budget. Lesson type and topic are resolved client-side against the
 * cached course structure (see `@/lib/utils/pacing`), so this needs no join.
 */
export async function fetchLessonsCompletedToday(
  _userId: string,
  localDate: string
): Promise<string[]> {
  const dayStart = new Date(`${localDate}T00:00:00`);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const { data } = await apiFetch<{ lesson_id: string | null; completed_at: string }[]>(
    '/v1/me/lesson-progress',
    { query: { completed: 'true', from: dayStart.toISOString(), to: dayEnd.toISOString() } }
  );

  return (data ?? []).map((row) => row.lesson_id).filter((id): id is string => !!id);
}

export async function fetchActiveDaysCount(_userId: string): Promise<number> {
  const { data } = await apiFetch<{ active_days: number | null }[]>('/v1/me/streak');

  return data?.[0]?.active_days ?? 0;
}
