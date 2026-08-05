/* eslint-env node */
// Provide dummy Supabase env vars so modules that construct the client at import
// time (lib/supabase.ts) don't throw "supabaseUrl is required." under Jest.
// Real values are only needed for e2e (Playwright), not unit tests.
process.env.EXPO_PUBLIC_SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'test-anon-key';

// AsyncStorage's native module is null under Jest, so any module importing it throws at
// import time — even one whose tested logic is pure. Use the package's official mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Under Jest, Platform.OS is native, so supabaseStorage takes its SecureStore branch and
// does `await import('expo-secure-store')`. Babel does not transform that to require() here,
// so Node rejects it with ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG — asynchronously, from
// the Supabase client's _initialize, which lands the error on whichever test is running and
// can abort the worker. Mocking expo-secure-store does not help: the failure is the import
// mechanism, not module resolution. Swap the whole adapter for an in-memory one instead.
jest.mock('@/lib/supabaseStorage', () => {
  const store = new Map();
  return {
    supabaseStorage: {
      getItem: async (key) => (store.has(key) ? store.get(key) : null),
      setItem: async (key, value) => {
        store.set(key, value);
      },
      removeItem: async (key) => {
        store.delete(key);
      },
    },
    clearSupabaseAuthStorage: async () => {
      store.clear();
    },
  };
});

// Reanimated/Gesture Handler are used by the ordering exercise. Reanimated's Jest
// setup installs the worklet shims; Gesture Handler's makes GestureDetector render
// as a plain view under test.
require('react-native-reanimated').setUpTests?.();
require('react-native-gesture-handler/jestSetup');
