import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SEEN_QUESTS_KEY } from '@/lib/storageKeys';

interface SeenQuestsState {
  /** Quest ids the user has already seen in the catalog (unlock acknowledged). */
  seenIds: string[];
  /** Add quest ids to the seen set (idempotent). */
  markSeen: (ids: string[]) => void;
}

export const useSeenQuestsStore = create<SeenQuestsState>()(
  persist(
    (set, get) => ({
      seenIds: [],
      markSeen: (ids) => set({ seenIds: Array.from(new Set([...get().seenIds, ...ids])) }),
    }),
    { name: SEEN_QUESTS_KEY, storage: createJSONStorage(() => AsyncStorage) }
  )
);

export { newQuestCount } from '@/lib/utils/questBadge';
