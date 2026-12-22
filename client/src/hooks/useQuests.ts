import { useCallback } from 'react';
import { randomUUID } from 'expo-crypto';
import { useMutation, useQuery, type MutateOptions } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import type { QuestVars } from '@/lib/queryClient';
import { fetchActiveQuests, fetchAllUserQuests } from '@/lib/api/quests';
import { useUserStore } from '@/stores/useUserStore';

/** Active quests shown on the dashboard. */
export function useActiveQuests() {
  const userId = useUserStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.quests.active(userId),
    queryFn: () => fetchActiveQuests(userId as string),
    enabled: !!userId,
    staleTime: Infinity,
  });
}

/** All of the user's quests for the catalog page (split by status in the screen). */
export function useQuestCatalog() {
  const userId = useUserStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.quests.catalog(userId),
    queryFn: () => fetchAllUserQuests(userId as string),
    enabled: !!userId,
    staleTime: Infinity,
  });
}

// Thin mutation hooks — they attach to the keyed defaults registered in
// `lib/queryClient.tsx` (which own the mutationFn + optimistic logic).
// Components call `mutate({ userId, questId })`; each call gets its own `requestId`
// (the server's idempotency key), kept with the write if it is queued offline.
export interface QuestMutationVars {
  userId: string;
  questId: string;
}
type QuestMutateOptions = MutateOptions<void, Error, QuestVars>;

const useQuestMutation = (mutationKey: readonly unknown[]) => {
  const mutation = useMutation<void, Error, QuestVars>({ mutationKey });
  const { mutate: mutateWithKey, mutateAsync: mutateAsyncWithKey } = mutation;
  const mutate = useCallback(
    (vars: QuestMutationVars, options?: QuestMutateOptions) =>
      mutateWithKey({ ...vars, requestId: randomUUID() }, options),
    [mutateWithKey]
  );
  const mutateAsync = useCallback(
    (vars: QuestMutationVars, options?: QuestMutateOptions) =>
      mutateAsyncWithKey({ ...vars, requestId: randomUUID() }, options),
    [mutateAsyncWithKey]
  );
  return { ...mutation, mutate, mutateAsync };
};

export const useLogQuestRep = () => useQuestMutation(queryKeys.mutations.logQuestRep());
export const useUndoLastRep = () => useQuestMutation(queryKeys.mutations.undoLastRep());
export const useAddQuest = () => useQuestMutation(queryKeys.mutations.addQuest());
export const usePauseQuest = () => useQuestMutation(queryKeys.mutations.pauseQuest());
export const useArchiveQuest = () => useQuestMutation(queryKeys.mutations.archiveQuest());
export const useUnarchiveQuest = () => useQuestMutation(queryKeys.mutations.unarchiveQuest());
export const useRepeatQuest = () => useQuestMutation(queryKeys.mutations.repeatQuest());
