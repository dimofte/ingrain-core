import { Platform } from 'react-native';
import { SUPABASE_AUTH_STORAGE_KEY } from './storageKeys';

type SupabaseAuthStorageAdapter = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

type SecureStoreModule = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

const SecureStore: SecureStoreModule | null =
  Platform.OS === 'web' ? null : (require('expo-secure-store') as SecureStoreModule);

/**
 * Cross-platform storage adapter for Supabase auth.
 *
 * - Native (iOS/Android): Uses SecureStore for encrypted storage
 * - Web: Uses window.localStorage
 *
 * This ensures secure token storage on mobile while maintaining
 * compatibility with web builds.
 */
export const supabaseStorage: SupabaseAuthStorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }
    // Native: use SecureStore
    return await SecureStore!.getItemAsync(key);
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    // Native: use SecureStore
    await SecureStore!.setItemAsync(key, value);
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }
    // Native: use SecureStore
    await SecureStore!.deleteItemAsync(key);
  },
};

/**
 * Clear all Supabase auth storage.
 * Used during logout to ensure no auth state persists.
 */
export const clearSupabaseAuthStorage = async (): Promise<void> => {
  await supabaseStorage.removeItem(SUPABASE_AUTH_STORAGE_KEY);
};
