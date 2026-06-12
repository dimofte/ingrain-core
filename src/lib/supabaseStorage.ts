import { Platform } from 'react-native';
import { SUPABASE_AUTH_STORAGE_KEY } from './storageKeys';

type SupabaseAuthStorageAdapter = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

type SecureStoreModule = typeof import('expo-secure-store');

let secureStoreModule: SecureStoreModule | null = null;

const getSecureStore = async (): Promise<SecureStoreModule> => {
  if (Platform.OS === 'web') {
    throw new Error('SecureStore is not available on web');
  }

  if (secureStoreModule) {
    return secureStoreModule;
  }

  secureStoreModule = await import('expo-secure-store');
  return secureStoreModule;
};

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
    const SecureStore = await getSecureStore();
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
    const SecureStore = await getSecureStore();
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
    const SecureStore = await getSecureStore();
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
