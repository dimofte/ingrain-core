import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSupabaseAuthStorage } from './supabaseStorage';
import { REACT_QUERY_CACHE_KEY, SEEN_QUESTS_KEY } from './storageKeys';

/**
 * Clear all persisted local data.
 *
 * This includes:
 * - Supabase auth session (via SecureStore on native, localStorage on web)
 * - React Query persisted cache
 *
 * Settings are NOT cleared here: they are persisted per user id, and wiping the
 * whole blob would take other accounts on this device with it. `logout()` calls
 * `useSettingsStore.reset(userId)` to drop just the departing user's settings.
 *
 * Used during logout to ensure a clean slate.
 */
export const clearAllLocalData = async (): Promise<void> => {
  try {
    // Clear Supabase auth storage
    await clearSupabaseAuthStorage();

    // Clear React Query persisted cache
    await AsyncStorage.removeItem(REACT_QUERY_CACHE_KEY);

    // Clear persisted seen-quests store
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(REACT_QUERY_CACHE_KEY);
        window.localStorage.removeItem(SEEN_QUESTS_KEY);
      }
    } else {
      await AsyncStorage.removeItem(SEEN_QUESTS_KEY);
    }

    if (__DEV__) {
      console.log('All local data cleared successfully');
    }
  } catch (error) {
    console.error('Error clearing local data:', error);
    throw error;
  }
};
