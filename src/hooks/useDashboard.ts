import { useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import {
  fetchCurrentLesson,
  fetchDashboardStats,
  fetchIsFirstTimeUser,
  fetchActiveDaysCount,
} from '@/lib/api/progress';
import { fetchActiveQuests } from '@/lib/api/quests';
import { fetchCourseStructure } from '@/lib/api/topics';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLessonsCompletedToday } from '@/hooks/usePacing';
import {
  isAnchorPending,
  isAtHardLimit,
  summarizeToday,
  NO_PRIMERS_TODAY,
} from '@/lib/utils/pacing';
import { findLastOpenedTopic } from '@/lib/utils/courseStructure';
import {
  calculateCurrentSectionProgress,
  calculateCourseProgressPercent,
  calculateSectionWeight,
} from '@/lib/utils/progressCalculations';
import type { DashboardData, SectionProgressData } from '@/types/dashboard';
import type { Topic, SectionWithTopics } from '@/types';

/** Base `Topic` fields, dropping the computed `status` / `lessons`. */
function toTopic(topic: SectionWithTopics['topics'][number]): Topic {
  return {
    id: topic.id,
    section_id: topic.section_id,
    name: topic.name,
    description: topic.description,
    order: topic.order,
    created_at: topic.created_at,
  };
}

/**
 * Find the active topic from the course structure.
 * Returns the topic with status 'active'.
 */
function findActiveTopic(sections: SectionWithTopics[]): Topic | null {
  for (const section of sections) {
    for (const topic of section.topics) {
      if (topic.status === 'active') {
        // Return just the base Topic fields (without lessons array)
        return toTopic(topic);
      }
    }
  }
  return null;
}

export function useDashboard(courseId: string) {
  const userId = useAuthStore((s) => s.user?.id);
  // Shared query key with the lesson list — one request, two consumers.
  const { data: completedToday } = useLessonsCompletedToday();

  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.lessons.current(courseId, userId),
        queryFn: () => fetchCurrentLesson(userId as string, courseId),
        enabled: !!userId && !!courseId,
        staleTime: Infinity,
      },
      {
        queryKey: queryKeys.quests.active(userId),
        queryFn: () => fetchActiveQuests(userId as string),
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
      {
        queryKey: queryKeys.courses.structure(courseId, userId),
        queryFn: () => fetchCourseStructure(courseId, userId as string),
        enabled: !!userId && !!courseId,
        staleTime: Infinity,
      },
    ],
  });

  const [
    lessonResult,
    activeQuestsResult,
    statsResult,
    firstTimeResult,
    activeDaysResult,
    structureResult,
  ] = results;
  const isPending = results.some((result) => result.isPending);
  const isError = results.some((result) => result.isError);
  const errorResult = results.find((result) => result.error);

  // Compute section progress data from course structure
  const sectionProgress: SectionProgressData[] = structureResult.data
    ? structureResult.data.map((s) => ({
        id: s.id,
        status: s.status,
        weight: calculateSectionWeight(s),
      }))
    : [];
  const currentSectionProgress = structureResult.data
    ? calculateCurrentSectionProgress(structureResult.data)
    : 0;

  // Find the active topic for the hero card
  const currentTopic = structureResult.data ? findActiveTopic(structureResult.data) : null;

  // 'Latest topic' hero: the last topic opened, plus today's pacing tally — which
  // decides both whether the hero switches at all and its no-teaser fallback copy.
  const lastOpenedTopic = structureResult.data ? findLastOpenedTopic(structureResult.data) : null;
  const lastCompletedTopic = lastOpenedTopic ? toTopic(lastOpenedTopic) : null;
  const todaysPrimers = structureResult.data
    ? summarizeToday(completedToday ?? [], structureResult.data)
    : NO_PRIMERS_TODAY;
  const anchorPending = structureResult.data
    ? isAnchorPending(structureResult.data, completedToday ?? [])
    : false;

  // Calculate completion percentage from structure (more accurate than lesson index)
  const completionPercentage = structureResult.data
    ? calculateCourseProgressPercent(structureResult.data)
    : 0;

  const data: DashboardData | undefined =
    lessonResult.data !== undefined &&
    activeQuestsResult.data !== undefined &&
    statsResult.data !== undefined &&
    firstTimeResult.data !== undefined &&
    activeDaysResult.data !== undefined &&
    structureResult.data !== undefined
      ? {
          currentLesson: lessonResult.data ?? null,
          activeQuests: activeQuestsResult.data ?? [],
          stats: {
            ...statsResult.data,
            completionPercentage, // Override with accurate calculation from structure
          },
          isFirstTimeUser: firstTimeResult.data,
          activeDays: activeDaysResult.data,
          sectionProgress,
          currentSectionProgress,
          currentTopic,
          lastCompletedTopic,
          primersToday: todaysPrimers.primerCount,
          anchorPending,
          atHardLimit: isAtHardLimit(todaysPrimers),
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
