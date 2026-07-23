import { supabase } from '../supabase';
import { clearAllLocalData } from '../clearLocalData';
import { queryClient } from '../queryClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

/**
 * Logout user and clear all local data.
 *
 * This function performs a complete logout:
 * 1. Signs out from Supabase (invalidates session)
 * 2. Clears all local storage (auth tokens, query cache, onboarding flags)
 * 3. Clears React Query cache in memory
 *
 * After logout, user will be redirected to login by the AuthGuard.
 */
export const logout = async (): Promise<void> => {
  // Captured before sign-out: the auth listener clears the active user as soon
  // as the session goes away, and we need the id to drop the right settings.
  const userId = useAuthStore.getState().user?.id ?? null;

  try {
    // Sign out from Supabase
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Error during Supabase sign out:', error);
      // Continue with local cleanup even if sign out fails
    }

    // Clear all persisted local data
    await clearAllLocalData();

    // Reset in-memory stores
    useAuthStore.getState().clear();
    useSettingsStore.getState().reset(userId);

    // Clear React Query cache in memory
    queryClient.clear();

    if (__DEV__) {
      console.log('Logout complete: session, local data, and cache cleared');
    }
  } catch (error) {
    console.error('Error during logout:', error);
    // Still try to clear local data
    try {
      await clearAllLocalData();
      useAuthStore.getState().clear();
      useSettingsStore.getState().reset(userId);
      queryClient.clear();
    } catch (cleanupError) {
      console.error('Error during cleanup after logout failure:', cleanupError);
    }
    throw error;
  }
};
