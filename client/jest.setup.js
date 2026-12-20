/* eslint-env node */
// Modules that build the API base URL at import time (lib/api/http.ts, lib/auth/authClient.ts)
// need a value under Jest. Unit tests mock fetch; nothing listens on this address.
process.env.EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// AsyncStorage's native module is null under Jest, so any module importing it throws at
// import time — even one whose tested logic is pure. Use the package's official mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Under Jest, Platform.OS is native, so authStorage takes its SecureStore branch and
// does `await import('expo-secure-store')`. Babel does not transform that to require() here,
// so Node rejects it with ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG — asynchronously, which
// lands the error on whichever test is running and can abort the worker. Mocking
// expo-secure-store does not help: the failure is the import mechanism, not module
// resolution. Swap the whole module for an in-memory one with the same API instead.
jest.mock('@/lib/authStorage', () => {
  const store = new Map();
  const TOKEN_KEY = 'eql-auth-token';
  const USER_KEY = 'eql-auth-user';
  const authStorage = {
    getItem: async (key) => (store.has(key) ? store.get(key) : null),
    setItem: async (key, value) => {
      store.set(key, value);
    },
    removeItem: async (key) => {
      store.delete(key);
    },
  };
  return {
    authStorage,
    getAuthToken: () => authStorage.getItem(TOKEN_KEY),
    setAuthToken: (token) => authStorage.setItem(TOKEN_KEY, token),
    getStoredUser: async () => {
      const raw = await authStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    },
    setStoredUser: (user) => authStorage.setItem(USER_KEY, JSON.stringify(user)),
    clearAuthStorage: async () => {
      store.delete(TOKEN_KEY);
      store.delete(USER_KEY);
    },
  };
});

// Reanimated/Gesture Handler are used by the ordering exercise. Reanimated's Jest
// setup installs the worklet shims; Gesture Handler's makes GestureDetector render
// as a plain view under test.
require('react-native-reanimated').setUpTests?.();
require('react-native-gesture-handler/jestSetup');
