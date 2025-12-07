import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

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

// SSR-safe storage
const createSSRSafeStorage = (): StateStorage => {
    // Skip storage during SSR
    if (typeof window === 'undefined') {
        return {
            getItem: () => null,
            setItem: () => { },
            removeItem: () => { },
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
            theme: 'light',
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
            storage: createJSONStorage(() => createSSRSafeStorage()),
        }
    )
);
