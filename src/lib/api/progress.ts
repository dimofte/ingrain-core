import { supabase } from '@/lib/supabase';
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
  userId: string,
  courseId: string
): Promise<UserCourseProgressRow | null> {
  const { data, error } = await supabase
    .from('user_course_progress')
    .select('current_lesson_id, current_topic_id, current_section_id, completed_at')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .limit(1);

  if (error) {
    throw error;
  }

  return (data as UserCourseProgressRow[] | null)?.[0] ?? null;
}

/**
 * Update the user's current topic position.
 * Called when a topic is completed to advance to the next topic.
 */
export async function updateCurrentTopic(
  userId: string,
  courseId: string,
  topicId: string,
  sectionId: string
): Promise<void> {
  const { error } = await supabase.from('user_course_progress').upsert(
    {
      user_id: userId,
      course_id: courseId,
      current_topic_id: topicId,
      current_section_id: sectionId,
    },
    {
      onConflict: 'user_id,course_id',
    }
  );

  if (error) {
    throw error;
  }
}

export async function fetchCurrentLesson(userId: string, courseId: string): Promise<Lesson | null> {
  const courseProgress = await fetchUserCourseProgress(userId, courseId);

  const currentLessonId = courseProgress?.current_lesson_id;
  if (currentLessonId) {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('id', currentLessonId)
      .limit(1);

    if (error) {
      throw error;
    }

    const lesson = (data as Lesson[] | null)?.[0] ?? null;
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
    supabase.from('user_streaks').select('current_streak').eq('user_id', userId).limit(1),
    fetchUserCourseProgress(userId, courseId),
  ]);

  if (streak.error) {
    throw streak.error;
  }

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

export async function fetchIsFirstTimeUser(userId: string): Promise<boolean> {
  // Check if user has any course progress entry (created on first lesson completion)
  // This is more efficient than counting user_lesson_progress rows
  const { data, error } = await supabase
    .from('user_course_progress')
    .select('course_id')
    .eq('user_id', userId)
    .limit(1);

  if (error) {
    throw error;
  }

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
  userId: string,
  localDate: string
): Promise<string[]> {
  const dayStart = new Date(`${localDate}T00:00:00`);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const { data, error } = await supabase
    .from('user_lesson_progress')
    .select('lesson_id')
    .eq('user_id', userId)
    .eq('is_completed', true)
    .gte('completed_at', dayStart.toISOString())
    .lt('completed_at', dayEnd.toISOString());

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => row.lesson_id).filter((id): id is string => !!id);
}

export async function fetchActiveDaysCount(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('user_streaks')
    .select('active_days')
    .eq('user_id', userId)
    .limit(1);

  if (error) {
    throw error;
  }

  return data?.[0]?.active_days ?? 0;
}
