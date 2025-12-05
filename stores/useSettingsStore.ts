import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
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
 * Settings Store - With Persist
 * Per architecture docs: useSettingsStore manages app settings
 */
export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            theme: 'dark',
            notificationsEnabled: false,
            notificationTime: '09:00',
            hasCompletedOnboarding: false,

            setTheme: (theme) => set({ theme }),

            setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),

            setNotificationTime: (time) => set({ notificationTime: time }),

            setOnboardingComplete: () => set({ hasCompletedOnboarding: true }),
        }),
        {
            name: 'eql-settings',
            storage: createJSONStorage(() => createSSRSafeStorage()),
        }
    )
);
