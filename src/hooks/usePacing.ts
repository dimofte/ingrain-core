/**
 * Hooks for the daily primer pacing limits (see `@/lib/utils/pacing`).
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchLessonsCompletedToday } from '@/lib/api/progress';
import { getLocalDateString } from '@/hooks/useLessonProgress';
import { useCourseStructure } from '@/hooks/useCourseStructure';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  applyPacingToStructure,
  isAtHardLimit,
  summarizeToday,
  NO_PRIMERS_TODAY,
  type TodaysPrimers,
} from '@/lib/utils/pacing';
import type { SectionWithTopics } from '@/types/section';

/**
 * Lesson ids first completed today (user's local day). Shared query key, so every
 * consumer — lesson list, dashboard, lesson player — reuses the one request.
 */
export function useLessonsCompletedToday() {
  const userId = useAuthStore((s) => s.user?.id);
  const localDate = getLocalDateString();

  return useQuery<string[]>({
    queryKey: queryKeys.progress.completedToday(userId, localDate),
    queryFn: () => fetchLessonsCompletedToday(userId as string, localDate),
    enabled: !!userId,
    staleTime: Infinity,
  });
}

export interface PacedCourseStructure {
  /** Course structure with `pacing` marked on the current lesson. */
  data: SectionWithTopics[] | undefined;
  /** Today's tally, after drills and the exempt opening arc are removed. */
  todaysPrimers: TodaysPrimers;
  /** True once the day's two-topic budget is spent. */
  atHardLimit: boolean;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * The course structure the lesson list renders: statuses from progress, plus the
 * pacing state layered on top of the single `current` lesson.
 */
export function usePacedCourseStructure(courseId: string): PacedCourseStructure {
  const structure = useCourseStructure(courseId);
  const today = useLessonsCompletedToday();

  const sections = structure.data;
  const completedToday = today.data;

  const data = useMemo(
    () => (sections ? applyPacingToStructure(sections, completedToday ?? []) : undefined),
    [sections, completedToday]
  );

  const todaysPrimers = useMemo(
    () => (sections ? summarizeToday(completedToday ?? [], sections) : NO_PRIMERS_TODAY),
    [sections, completedToday]
  );

  return {
    data,
    todaysPrimers,
    atHardLimit: isAtHardLimit(todaysPrimers),
    // The pacing query is additive: a failure there must not blank the lesson list,
    // so only the structure query drives the error state.
    isPending: structure.isPending,
    isError: structure.isError,
    refetch: () => {
      structure.refetch();
      today.refetch();
    },
  };
}
