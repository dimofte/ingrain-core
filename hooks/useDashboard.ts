import { useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import { fetchLessonsForCourse } from '@/lib/api/lessons';
import { useAuthStore } from '@/stores/useAuthStore';
import type { DashboardData, DashboardStats, PracticeItem } from '@/types/dashboard';
import type { Lesson } from '@/types/lesson';

type UserCourseProgressRow = {
  current_lesson_id: string | null;
  completed_at: string | null;
};

type PracticeRow = {
  practice_id: string;
  today_practice: number | null;
  practice:
    | {
        id: string;
        title: string;
        description: string | null;
      }
    | {
        id: string;
        title: string;
        description: string | null;
      }[]
    | null;
};

const normalizePractice = (practice: PracticeRow['practice']) =>
  Array.isArray(practice) ? practice[0] : practice;

async function fetchUserCourseProgress(
  userId: string,
  courseId: string
): Promise<UserCourseProgressRow | null> {
  const { data, error } = await supabase
    .from('user_course_progress')
    .select('current_lesson_id, completed_at')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .limit(1);

  if (error) {
    throw error;
  }

  return (data as UserCourseProgressRow[] | null)?.[0] ?? null;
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

export async function fetchCurrentPractice(userId: string): Promise<PracticeItem | null> {
  const { data, error } = await supabase
    .from('user_practice')
    .select('practice_id, today_practice, practice:practice_options(id, title, description)')
    .eq('user_id', userId)
    .eq('is_active', true)
    .limit(1);

  if (error) {
    throw error;
  }

  const row = (data as PracticeRow[] | null)?.[0];
  if (!row) {
    return null;
  }

  const practice = normalizePractice(row.practice);
  if (!practice) {
    return null;
  }

  return {
    id: practice.id,
    title: practice.title,
    description: practice.description,
    practiceCount: row.today_practice ?? 0,
  };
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

export async function fetchDashboardData(userId: string, courseId: string): Promise<DashboardData> {
  const [currentLesson, currentPractice, stats] = await Promise.all([
    fetchCurrentLesson(userId, courseId),
    fetchCurrentPractice(userId),
    fetchDashboardStats(userId, courseId),
  ]);

  return {
    currentLesson,
    currentPractice,
    stats,
  };
}

export function useDashboard(courseId: string) {
  const userId = useAuthStore((s) => s.user?.id);

  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.lessons.current(courseId, userId),
        queryFn: () => fetchCurrentLesson(userId as string, courseId),
        enabled: !!userId && !!courseId,
        staleTime: Infinity,
      },
      {
        queryKey: queryKeys.practice.current(userId),
        queryFn: () => fetchCurrentPractice(userId as string),
        enabled: !!userId,
        staleTime: Infinity,
      },
      {
        queryKey: queryKeys.progress.stats(courseId, userId),
        queryFn: () => fetchDashboardStats(userId as string, courseId),
        enabled: !!userId && !!courseId,
        staleTime: Infinity,
      },
    ],
  });

  const [lessonResult, practiceResult, statsResult] = results;
  const isPending = results.some((result) => result.isPending);
  const isError = results.some((result) => result.isError);
  const errorResult = results.find((result) => result.error);

  const data: DashboardData | undefined =
    lessonResult.data !== undefined &&
    practiceResult.data !== undefined &&
    statsResult.data !== undefined
      ? {
          currentLesson: lessonResult.data ?? null,
          currentPractice: practiceResult.data ?? null,
          stats: statsResult.data,
        }
      : undefined;

  const refetch = () => {
    results.forEach((result) => result.refetch());
  };

  return {
    data,
    isPending,
    isError,
    error: (errorResult?.error as Error | null) ?? null,
    refetch,
  };
}
