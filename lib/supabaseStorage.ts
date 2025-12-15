import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { StorageAdapter } from '@supabase/supabase-js';
import { SUPABASE_AUTH_STORAGE_KEY } from './storageKeys';

/**
 * Cross-platform storage adapter for Supabase auth.
 *
 * - Native (iOS/Android): Uses SecureStore for encrypted storage
 * - Web: Uses window.localStorage
 *
 * This ensures secure token storage on mobile while maintaining
 * compatibility with web builds.
 */
export const supabaseStorage: StorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }
    // Native: use SecureStore
    return await SecureStore.getItemAsync(key);
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    // Native: use SecureStore
    await SecureStore.setItemAsync(key, value);
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }
    // Native: use SecureStore
    await SecureStore.deleteItemAsync(key);
  },
};

/**
 * Clear all Supabase auth storage.
 * Used during logout to ensure no auth state persists.
 */
export const clearSupabaseAuthStorage = async (): Promise<void> => {
  await supabaseStorage.removeItem(SUPABASE_AUTH_STORAGE_KEY);
};
