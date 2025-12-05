import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'dark' | 'light' | 'system';

interface SettingsState {
    // Theme
    theme: Theme;

    // Notifications
    notificationsEnabled: boolean;
    notificationTime: string; // HH:mm format

    // Onboarding
    hasCompletedOnboarding: boolean;

    // Actions
    setTheme: (theme: Theme) => void;
    setNotificationsEnabled: (enabled: boolean) => void;
    setNotificationTime: (time: string) => void;
    setOnboardingComplete: () => void;
}

/**
 * Settings Store - Uses Immer + Persist
 * Per architecture docs: useSettingsStore uses Immer middleware
 */
export const useSettingsStore = create<SettingsState>()(
    persist(
        immer((set) => ({
            theme: 'dark',
            notificationsEnabled: false,
            notificationTime: '09:00',
            hasCompletedOnboarding: false,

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
        })),
        {
            name: 'eql-settings',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
