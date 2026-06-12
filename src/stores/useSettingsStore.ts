import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { SETTINGS_STORAGE_KEY } from '@/lib/storageKeys';

type Theme = 'dark' | 'light' | 'system';

interface SettingsState {
  // Theme
  theme: Theme;

  // Notifications
  notificationsEnabled: boolean;
  notificationTime: string; // HH:mm format

  // Onboarding
  hasCompletedOnboarding: boolean;

  // Hydration
  hasHydrated: boolean;

  // Actions
  setTheme: (theme: Theme) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setNotificationTime: (time: string) => void;
  setOnboardingComplete: () => void;
  reset: () => void;
  setHydrated: (hydrated: boolean) => void;
}

const DEFAULT_SETTINGS: Omit<
  SettingsState,
  | 'setTheme'
  | 'setNotificationsEnabled'
  | 'setNotificationTime'
  | 'setOnboardingComplete'
  | 'reset'
  | 'setHydrated'
> = {
  theme: 'light',
  notificationsEnabled: false,
  notificationTime: '09:00',
  hasCompletedOnboarding: false,
  hasHydrated: false,
};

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
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    immer((set) => ({
      ...DEFAULT_SETTINGS,

      setTheme: (theme) =>
        set((state) => {
          state.theme = theme;
        }),

      setNotificationsEnabled: (enabled) =>
        set((state) => {
          state.notificationsEnabled = enabled;
        }),

      setNotificationTime: (time) =>
        set((state) => {
          state.notificationTime = time;
        }),

      setOnboardingComplete: () =>
        set((state) => {
          state.hasCompletedOnboarding = true;
        }),

      reset: () =>
        set((state) => {
          state.theme = DEFAULT_SETTINGS.theme;
          state.notificationsEnabled = DEFAULT_SETTINGS.notificationsEnabled;
          state.notificationTime = DEFAULT_SETTINGS.notificationTime;
          state.hasCompletedOnboarding = DEFAULT_SETTINGS.hasCompletedOnboarding;
        }),

      setHydrated: (hydrated) =>
        set((state) => {
          state.hasHydrated = hydrated;
        }),
    })),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => createSSRSafeStorage()),
      partialize: (state) => ({
        theme: state.theme,
        notificationsEnabled: state.notificationsEnabled,
        notificationTime: state.notificationTime,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Failed to rehydrate settings store:', error);
        }
        state?.setHydrated(true);
      },
    }
  )
);
