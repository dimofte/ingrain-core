import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSupabaseAuthStorage } from './supabaseStorage';
import {
  SUPABASE_AUTH_STORAGE_KEY,
  REACT_QUERY_CACHE_KEY,
  ONBOARDING_COMPLETE_KEY,
} from './storageKeys';

/**
 * Clear all persisted local data.
 *
 * This includes:
 * - Supabase auth session (via SecureStore on native, localStorage on web)
 * - React Query persisted cache
 * - Onboarding completion flag
 *
 * Used during logout to ensure a clean slate.
 */
export const clearAllLocalData = async (): Promise<void> => {
  try {
    // Clear Supabase auth storage
    await clearSupabaseAuthStorage();

    // Clear React Query persisted cache
    await AsyncStorage.removeItem(REACT_QUERY_CACHE_KEY);

    // Clear onboarding flag
    await AsyncStorage.removeItem(ONBOARDING_COMPLETE_KEY);

    if (__DEV__) {
      console.log('All local data cleared successfully');
    }
  } catch (error) {
    console.error('Error clearing local data:', error);
    throw error;
  }
};
