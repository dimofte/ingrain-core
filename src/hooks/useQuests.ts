import { useMutation, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { fetchActiveQuests, fetchAllUserQuests } from '@/lib/api/quests';
import { useAuthStore } from '@/stores/useAuthStore';

/** Active quests shown on the dashboard. */
export function useActiveQuests() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.quests.active(userId),
    queryFn: () => fetchActiveQuests(userId as string),
    enabled: !!userId,
    staleTime: Infinity,
  });
}

/** All of the user's quests for the catalog page (split by status in the screen). */
export function useQuestCatalog() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.quests.catalog(userId),
    queryFn: () => fetchAllUserQuests(userId as string),
    enabled: !!userId,
    staleTime: Infinity,
  });
}

// Thin mutation hooks — they attach to the keyed defaults registered in
// `lib/queryClient.tsx`. Components call `mutate({ userId, questId })`.
export const useLogQuestRep = () => useMutation({ mutationKey: queryKeys.mutations.logQuestRep() });
export const useUndoLastRep = () => useMutation({ mutationKey: queryKeys.mutations.undoLastRep() });
export const useAddQuest = () => useMutation({ mutationKey: queryKeys.mutations.addQuest() });
export const usePauseQuest = () => useMutation({ mutationKey: queryKeys.mutations.pauseQuest() });
export const useArchiveQuest = () =>
  useMutation({ mutationKey: queryKeys.mutations.archiveQuest() });
export const useRepeatQuest = () => useMutation({ mutationKey: queryKeys.mutations.repeatQuest() });
