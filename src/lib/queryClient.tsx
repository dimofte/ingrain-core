import React from 'react';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REACT_QUERY_CACHE_KEY } from './storageKeys';
import { queryKeys } from './queryKeys';
import { completeLesson } from './api/lessons';
import { isClientError } from './api/http';
import {
  addQuest,
  pauseQuest,
  archiveQuest,
  unarchiveQuest,
  repeatQuest,
  logQuestRep,
  undoLastRep,
} from './api/quests';
import { setupOnlineManager } from './setupOnlineManager';
import { advanceCourseStructureForCompletion, isLessonComplete } from './utils/courseStructure';
import { applyRepDelta, applyStatusChange, applyRepeat } from './utils/questCache';
import type { CompleteLessonParams } from '@/hooks/useLessonProgress';
import type { SectionWithTopics } from '@/types/section';
import type { UserQuestView } from '@/types/quest';

/**
 * Offline mutations retry network and server failures (up to 3 times) but not a 4xx: the
 * server has answered definitively (e.g. QUEST_CAP_REACHED), so retrying only delays the
 * rollback.
 */
const retryUnlessClientError = (failureCount: number, error: unknown): boolean =>
  !isClientError(error) && failureCount < 3;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity, // Offline-first: cache data indefinitely by default
      gcTime: 1000 * 60 * 60 * 24, // 24 hours garbage collection
      retry: 2,
    },
  },
});

// ---------------------------------------------------------------------------
// Offline-first lesson completion (Constitution Principle III)
//
// The completion mutation is registered as a keyed default so that a mutation
// which was paused while offline (and persisted by PersistQueryClientProvider)
// can resume with a real `mutationFn` after an app reload. onMutate applies an
// optimistic advance to the cached course structure so the lesson shows as
// completed immediately — even with no connection — and rolls back on failure.
// ---------------------------------------------------------------------------
type CompleteLessonContext = {
  structureKey: ReturnType<typeof queryKeys.courses.structure>;
  previousStructure: SectionWithTopics[] | undefined;
  todayKey: ReturnType<typeof queryKeys.progress.completedToday>;
  previousToday: string[] | undefined;
};

function invalidateAfterCompletion({ userId, courseId, localDate }: CompleteLessonParams) {
  queryClient.invalidateQueries({ queryKey: queryKeys.progress.user(userId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.progress.isFirstTime(userId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.progress.activeDays(userId) });
  queryClient.invalidateQueries({
    queryKey: queryKeys.progress.completedToday(userId, localDate),
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.lessons.listWithProgress(courseId, userId),
  });
  queryClient.invalidateQueries({ queryKey: queryKeys.lessons.current(courseId, userId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.structure(courseId, userId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.topics.current(courseId, userId) });
  // Completing a lesson may unlock quests (server-side trigger) — refetch so the
  // dashboard unlock badge and the catalog reflect the newly-available quests.
  // (The post-lesson sheet is shown from the lesson player itself.)
  queryClient.invalidateQueries({ queryKey: queryKeys.quests.catalog(userId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.quests.active(userId) });
}

queryClient.setMutationDefaults(queryKeys.mutations.completeLesson(), {
  mutationFn: (variables: CompleteLessonParams) =>
    completeLesson(variables.userId, variables.lessonId, variables.localDate),

  onMutate: async (variables: CompleteLessonParams): Promise<CompleteLessonContext> => {
    const { userId, courseId, lessonId, localDate } = variables;
    const structureKey = queryKeys.courses.structure(courseId, userId);
    const todayKey = queryKeys.progress.completedToday(userId, localDate);
    // Prevent an in-flight refetch from clobbering the optimistic update.
    await queryClient.cancelQueries({ queryKey: structureKey });
    await queryClient.cancelQueries({ queryKey: todayKey });

    const previousStructure = queryClient.getQueryData<SectionWithTopics[]>(structureKey);
    const wasCompleted = previousStructure ? isLessonComplete(previousStructure, lessonId) : false;
    if (previousStructure) {
      queryClient.setQueryData<SectionWithTopics[]>(
        structureKey,
        advanceCourseStructureForCompletion(previousStructure, lessonId)
      );
    }

    // Daily pacing engages immediately, offline included. Only patch a list we
    // already have: seeding `[lessonId]` from nothing would hide the rest of the
    // day's completions until the query refetches.
    const previousToday = queryClient.getQueryData<string[]>(todayKey);
    if (previousToday && !wasCompleted && !previousToday.includes(lessonId)) {
      queryClient.setQueryData<string[]>(todayKey, [...previousToday, lessonId]);
    }

    return { structureKey, previousStructure, todayKey, previousToday };
  },

  onError: (error, _variables, onMutateResult) => {
    const ctx = onMutateResult as CompleteLessonContext | undefined;
    if (ctx?.previousStructure) {
      // Roll back the optimistic advance.
      queryClient.setQueryData(ctx.structureKey, ctx.previousStructure);
    } else if (ctx?.structureKey) {
      // Mutation was resumed after a reload (no in-memory snapshot) and then failed —
      // reconcile with server truth instead of leaving stale optimistic data.
      queryClient.invalidateQueries({ queryKey: ctx.structureKey });
    }
    if (ctx?.previousToday) {
      queryClient.setQueryData(ctx.todayKey, ctx.previousToday);
    } else if (ctx?.todayKey) {
      queryClient.invalidateQueries({ queryKey: ctx.todayKey });
    }
    if (__DEV__) {
      console.error('complete_lesson mutation failed', error);
    }
  },

  onSuccess: (_data, variables: CompleteLessonParams) => {
    // Refetch authoritative state so any optimistic drift is reconciled.
    invalidateAfterCompletion(variables);
  },

  retry: retryUnlessClientError,
});

// ---------------------------------------------------------------------------
// Offline-first quest mutations (Constitution Principle III)
//
// Each quest action is a keyed mutation default so a write paused while offline
// resumes after reload. onMutate optimistically transforms BOTH cached quest
// lists (dashboard `active` + `catalog`); onError rolls them back; onSuccess
// invalidates so server truth reconciles any drift.
// ---------------------------------------------------------------------------
interface QuestVars {
  userId: string;
  questId: string;
}
type QuestSnapshot = ReadonlyArray<readonly [readonly unknown[], UserQuestView[] | undefined]>;
type QuestContext = { snaps: QuestSnapshot };

function questListKeys(userId: string) {
  return [queryKeys.quests.active(userId), queryKeys.quests.catalog(userId)] as const;
}

async function snapshotQuestLists(userId: string): Promise<QuestSnapshot> {
  const keys = questListKeys(userId);
  await Promise.all(keys.map((k) => queryClient.cancelQueries({ queryKey: k })));
  return keys.map((k) => [k, queryClient.getQueryData<UserQuestView[]>(k)] as const);
}

function rollbackQuestLists(snaps: QuestSnapshot) {
  snaps.forEach(([k, prev]) => queryClient.setQueryData(k as unknown[], prev));
}

function invalidateQuestLists(userId: string) {
  questListKeys(userId).forEach((k) => queryClient.invalidateQueries({ queryKey: k }));
}

/** Register one quest mutation default with a shared optimistic snapshot/rollback. */
function registerQuestMutation(
  key: readonly unknown[],
  mutationFn: (userId: string, questId: string) => Promise<void>,
  transform: (list: UserQuestView[] | undefined, questId: string) => UserQuestView[]
) {
  queryClient.setMutationDefaults(key, {
    mutationFn: (v: QuestVars) => mutationFn(v.userId, v.questId),
    onMutate: async (v: QuestVars): Promise<QuestContext> => {
      const snaps = await snapshotQuestLists(v.userId);
      snaps.forEach(([k, prev]) =>
        queryClient.setQueryData(k as unknown[], transform(prev, v.questId))
      );
      return { snaps };
    },
    onError: (_e, _v, ctx) => {
      const c = ctx as QuestContext | undefined;
      if (c?.snaps) rollbackQuestLists(c.snaps);
    },
    onSuccess: (_d, v: QuestVars) => invalidateQuestLists(v.userId),
    retry: retryUnlessClientError,
  });
}

registerQuestMutation(queryKeys.mutations.logQuestRep(), logQuestRep, (list, id) =>
  applyRepDelta(list, id, 1, new Date().toISOString())
);
registerQuestMutation(queryKeys.mutations.undoLastRep(), undoLastRep, (list, id) =>
  applyRepDelta(list, id, -1, new Date().toISOString())
);
registerQuestMutation(queryKeys.mutations.addQuest(), addQuest, (list, id) =>
  applyStatusChange(list, id, 'active', { resetIfCompleted: true })
);
registerQuestMutation(queryKeys.mutations.pauseQuest(), pauseQuest, (list, id) =>
  applyStatusChange(list, id, 'available')
);
registerQuestMutation(queryKeys.mutations.archiveQuest(), archiveQuest, (list, id) =>
  applyStatusChange(list, id, 'archived')
);
registerQuestMutation(queryKeys.mutations.unarchiveQuest(), unarchiveQuest, (list, id) =>
  applyStatusChange(list, id, 'available', { resetIfCompleted: true })
);
registerQuestMutation(queryKeys.mutations.repeatQuest(), repeatQuest, (list, id) =>
  applyRepeat(list, id)
);

// Wire connectivity detection so paused mutations resume on reconnect.
// Platform-resolved: native uses NetInfo; web relies on the default browser events.
setupOnlineManager();

export const resetContentCache = async () => {
  await queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === 'lessons' || query.queryKey[0] === 'courses',
  });
  if (__DEV__) {
    console.log('Content cache invalidated');
  }
};

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: REACT_QUERY_CACHE_KEY,
  throttleTime: 3000,
});

interface Props {
  children: React.ReactNode;
}

export const AppQueryProvider = ({ children }: Props) => {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      // Bump the buster when persisted data (cache shapes, queued mutation variables)
      // stops matching the API: a mismatched cache, incl. queued mutations, is dropped.
      // 'api-v1': the Fastify API replaced Supabase.
      persistOptions={{ persister, buster: 'api-v1' }}
      onSuccess={() => {
        if (__DEV__) {
          console.log('Query cache restored successfully');
        }
        // Resume any completion mutations that were persisted while offline.
        queryClient.resumePausedMutations();
      }}>
      {children}
    </PersistQueryClientProvider>
  );
};
