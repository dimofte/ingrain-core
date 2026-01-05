import { useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import {
  fetchCurrentLesson,
  fetchDashboardStats,
  fetchIsFirstTimeUser,
  fetchActiveDaysCount,
} from '@/lib/api/progress';
import { fetchCurrentPractice } from '@/lib/api/practice';
import { useAuthStore } from '@/stores/useAuthStore';
import type { DashboardData } from '@/types/dashboard';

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
      {
        queryKey: queryKeys.progress.isFirstTime(userId),
        queryFn: () => fetchIsFirstTimeUser(userId as string),
        enabled: !!userId,
        staleTime: Infinity,
      },
      {
        queryKey: queryKeys.progress.activeDays(userId),
        queryFn: () => fetchActiveDaysCount(userId as string),
        enabled: !!userId,
        staleTime: Infinity,
      },
    ],
  });

  const [lessonResult, practiceResult, statsResult, firstTimeResult, activeDaysResult] = results;
  const isPending = results.some((result) => result.isPending);
  const isError = results.some((result) => result.isError);
  const errorResult = results.find((result) => result.error);

  const data: DashboardData | undefined =
    lessonResult.data !== undefined &&
    practiceResult.data !== undefined &&
    statsResult.data !== undefined &&
    firstTimeResult.data !== undefined &&
    activeDaysResult.data !== undefined
      ? {
          currentLesson: lessonResult.data ?? null,
          currentPractice: practiceResult.data ?? null,
          stats: statsResult.data,
          isFirstTimeUser: firstTimeResult.data,
          activeDays: activeDaysResult.data,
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
