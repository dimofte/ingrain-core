import { Platform } from 'react-native';
import { AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from './storageKeys';
import type { AuthUser } from '@/stores/useAuthStore';

type AuthStorageAdapter = {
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
 * Cross-platform storage adapter for the auth session.
 *
 * - Native (iOS/Android): Uses SecureStore for encrypted storage
 * - Web: Uses window.localStorage
 *
 * This ensures secure token storage on mobile while maintaining
 * compatibility with web builds.
 */
export const authStorage: AuthStorageAdapter = {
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

/** Bearer token for the API, or null when signed out. */
export const getAuthToken = (): Promise<string | null> =>
  authStorage.getItem(AUTH_TOKEN_STORAGE_KEY);

export const setAuthToken = (token: string): Promise<void> =>
  authStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);

const isAuthUser = (value: unknown): value is AuthUser => {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    (user.name === null || typeof user.name === 'string')
  );
};

/** The signed-in user as last confirmed by the API; null when missing or unreadable. */
export const getStoredUser = async (): Promise<AuthUser | null> => {
  const raw = await authStorage.getItem(AUTH_USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAuthUser(parsed) ? { id: parsed.id, email: parsed.email, name: parsed.name } : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user: AuthUser): Promise<void> =>
  authStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));

/** Remove the token and the stored user. Used on logout and when the API rejects the token. */
export const clearAuthStorage = async (): Promise<void> => {
  await authStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  await authStorage.removeItem(AUTH_USER_STORAGE_KEY);
};
