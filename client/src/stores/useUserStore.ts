import { create } from 'zustand';
import { useSettingsStore } from './useSettingsStore';

/** The learner. Core knows an id only: it keys the cache, the settings and the queued writes. */
export interface AppUser {
  id: string;
}

/** The built-in profile. The API uses the same id (`LOCAL_PROFILE_ID` in the server). */
export const LOCAL_USER: AppUser = { id: '00000000-0000-4000-8000-000000000001' };

interface UserState {
  user: AppUser | null;
  /** True while a host app restores its session. Never true with the local profile. */
  isLoading: boolean;
  setUser: (user: AppUser | null) => void;
  setLoading: (isLoading: boolean) => void;
}

/** Starts with the local profile. `configureApp({ identity })` changes that for a host app. */
export const useUserStore = create<UserState>((set) => ({
  user: LOCAL_USER,
  isLoading: false,

  setUser: (user) => {
    // Settings are stored per user id.
    useSettingsStore.getState().setActiveUser(user?.id ?? null);
    set({ user });
  },

  setLoading: (isLoading) => set({ isLoading }),
}));

useSettingsStore.getState().setActiveUser(LOCAL_USER.id);
