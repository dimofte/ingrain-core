import { authClient } from './authClient';
import { clearAllLocalData } from '../clearLocalData';
import { queryClient } from '../queryClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

/**
 * Logout user and clear all local data.
 *
 * This function performs a complete logout:
 * 1. Revokes the session on the API (best-effort: offline or an already-dead token is fine)
 * 2. Clears all local storage (auth token + user, query cache, onboarding flags)
 * 3. Clears React Query cache in memory
 *
 * After logout, user will be redirected to login by the AuthGuard.
 */
export const logout = async (): Promise<void> => {
  // Captured before cleanup: we need the id to drop the right settings.
  const userId = useAuthStore.getState().user?.id ?? null;

  try {
    // Revoke the session server-side. Never let this block the local sign-out: the API
    // may be unreachable, or the token already rejected (the 401 path lands here).
    try {
      const { error } = await authClient.signOut();
      if (error && __DEV__) {
        console.warn('API sign-out failed; clearing the local session anyway:', error.message);
      }
    } catch {
      // Network error: the local cleanup below is what matters.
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
