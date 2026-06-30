import { create } from 'zustand';

interface QuestAnnounceState {
  /**
   * Set true by the lesson-completion mutation when a lesson finishes. The
   * dashboard shows the unlock modal once when this is set AND there are
   * newly-unlocked unseen quests, then clears it. Session-only (not persisted).
   */
  pendingUnlock: boolean;
  setPendingUnlock: (v: boolean) => void;
}

export const useQuestAnnounceStore = create<QuestAnnounceState>((set) => ({
  pendingUnlock: false,
  setPendingUnlock: (v) => set({ pendingUnlock: v }),
}));
