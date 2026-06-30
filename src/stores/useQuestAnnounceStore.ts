import { create } from 'zustand';

interface QuestAnnounceState {
  /** Quest ids already announced via the unlock modal this app session (not persisted). */
  announcedIds: string[];
  announce: (ids: string[]) => void;
}

/**
 * Session-only memory of which newly-unlocked quests have already been shown in
 * the post-lesson unlock modal, so it pops at most once per quest per session.
 * Deliberately NOT persisted — a fresh launch may re-announce, which is fine.
 */
export const useQuestAnnounceStore = create<QuestAnnounceState>((set, get) => ({
  announcedIds: [],
  announce: (ids) => set({ announcedIds: Array.from(new Set([...get().announcedIds, ...ids])) }),
}));
