import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { SETTINGS_STORAGE_KEY } from '@/lib/storageKeys';

type Theme = 'dark' | 'light' | 'system';

/**
 * Settings that belong to a single account. Persisted per user id so a shared
 * device never shows one user another user's preferences or progress flags.
 */
export interface UserSettings {
  // Theme
  theme: Theme;

  // Notifications
  notificationsEnabled: boolean;
  notificationTime: string; // HH:mm format

  // Onboarding
  hasCompletedOnboarding: boolean;
  /**
   * User has engaged with the dashboard hero (tapped it, or completed the
   * first section — see `DashboardScreen`). Gates the topic teaser copy.
   */
  hasEngagedWithHero: boolean;
}

interface SettingsState extends UserSettings {
  /** Persisted settings for every account used on this device, keyed by user id. */
  byUser: Record<string, UserSettings>;

  /** Active user id, or null when logged out. Not persisted — set from auth. */
  currentUserId: string | null;

  // Hydration
  hasHydrated: boolean;

  // Actions
  setActiveUser: (userId: string | null) => void;
  setTheme: (theme: Theme) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setNotificationTime: (time: string) => void;
  setOnboardingComplete: () => void;
  setHeroEngaged: () => void;
  reset: (userId?: string | null) => void;
  setHydrated: (hydrated: boolean) => void;
}

const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'light',
  notificationsEnabled: false,
  notificationTime: '09:00',
  hasCompletedOnboarding: false,
  hasEngagedWithHero: false,
};

/** Bucket used while logged out, so pre-login changes are not silently dropped. */
const ANONYMOUS_USER_KEY = '__anonymous__';

const bucketKey = (userId: string | null | undefined) => userId ?? ANONYMOUS_USER_KEY;

const settingsFor = (
  byUser: Record<string, UserSettings>,
  userId: string | null | undefined
): UserSettings => ({ ...DEFAULT_USER_SETTINGS, ...byUser[bucketKey(userId)] });

// SSR-safe storage
const createSSRSafeStorage = (): StateStorage => {
  // Skip storage during SSR
  if (typeof window === 'undefined') {
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
  }

  if (Platform.OS === 'web') {
    return {
      getItem: (name) => {
        const value = localStorage.getItem(name);
        return value ?? null;
      },
      setItem: (name, value) => {
        localStorage.setItem(name, value);
      },
      removeItem: (name) => {
        localStorage.removeItem(name);
      },
    };
  }

  return AsyncStorage;
};

/**
 * Settings Store - With Persist & Immer
 * Per architecture docs: useSettingsStore manages app settings using Immer
 *
 * Only `byUser` is persisted. The `UserSettings` fields on the state root are a
 * read projection of the active user's bucket, so selectors stay flat
 * (`useSettingsStore((s) => s.theme)`).
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    immer<SettingsState>((set) => {
      /** Write a patch to the active user's bucket and refresh the projection. */
      const patchCurrent = (patch: Partial<UserSettings>) =>
        set((state) => {
          const next = { ...settingsFor(state.byUser, state.currentUserId), ...patch };
          state.byUser[bucketKey(state.currentUserId)] = next;
          Object.assign(state, next);
        });

      return {
        ...DEFAULT_USER_SETTINGS,
        byUser: {},
        currentUserId: null,
        hasHydrated: false,

        setActiveUser: (userId) =>
          set((state) => {
            state.currentUserId = userId;
            Object.assign(state, settingsFor(state.byUser, userId));
          }),

        setTheme: (theme) => patchCurrent({ theme }),

        setNotificationsEnabled: (notificationsEnabled) => patchCurrent({ notificationsEnabled }),

        setNotificationTime: (notificationTime) => patchCurrent({ notificationTime }),

        setOnboardingComplete: () => patchCurrent({ hasCompletedOnboarding: true }),

        setHeroEngaged: () => patchCurrent({ hasEngagedWithHero: true }),

        /**
         * Forget one account's settings (defaults to the active user) and drop
         * back to defaults. Other accounts on this device keep theirs.
         */
        reset: (userId) =>
          set((state) => {
            delete state.byUser[bucketKey(userId === undefined ? state.currentUserId : userId)];
            state.currentUserId = null;
            Object.assign(state, DEFAULT_USER_SETTINGS);
          }),

        setHydrated: (hydrated) =>
          set((state) => {
            state.hasHydrated = hydrated;
          }),
      };
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => createSSRSafeStorage()),
      version: 2,
      // v1 stored a single flat, device-wide settings object. It cannot be
      // attributed to an account, so it is dropped rather than leaked to
      // whichever user logs in first.
      migrate: () => ({ byUser: {} }),
      partialize: (state) => ({ byUser: state.byUser }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Failed to rehydrate settings store:', error);
        }
        if (state) {
          // Auth may have resolved before rehydration finished; re-project the
          // active user's settings from the buckets we just loaded.
          state.setActiveUser(state.currentUserId);
        }
        state?.setHydrated(true);
      },
    }
  )
);
