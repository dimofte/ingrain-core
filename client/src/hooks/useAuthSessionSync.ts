import { useEffect } from 'react';
import { setUnauthorizedHandler } from '@/lib/api/http';
import { authClient, captureSessionToken } from '@/lib/auth/authClient';
import { clearLocalSession, logout } from '@/lib/auth/logout';
import { applySession, toAuthUser } from '@/lib/auth/session';
import { getAuthToken, getStoredUser } from '@/lib/authStorage';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

/**
 * Restore the session at startup and keep it honest.
 *
 * 1. Hydrate from storage (no network): a stored token + user signs the app in at once, so
 *    an offline cold start works exactly like an online one.
 * 2. Validate with `get-session` in the background: a valid session refreshes the user; a
 *    rejected one (401 / no session) signs out locally; a network or server error keeps the
 *    stored session (offline-first: never sign out because the API is unreachable).
 *
 * Also routes any API `401` to the logout path.
 */
export const useAuthSessionSync = () => {
  useEffect(() => {
    let isMounted = true;
    const auth = useAuthStore.getState();
    const settings = useSettingsStore.getState();

    setUnauthorizedHandler(logout);

    /**
     * True while storage still holds the token the check was made with (or the refresh of it
     * that the check returned). False after a logout, or a new sign-in, raced the request:
     * its answer is then about a session that is gone and must not be applied.
     */
    const isStillCurrent = async (checked: string, refreshed: string | null) => {
      const stored = await getAuthToken();
      return stored !== null && (stored === checked || stored === refreshed);
    };

    // Same local cleanup as logout() (cache, queued mutations, stores), without the API
    // call: the server already said the session is gone.
    const signOutLocally = () => clearLocalSession();

    const restore = async () => {
      const [token, storedUser] = await Promise.all([getAuthToken(), getStoredUser()]);
      if (!isMounted) return;

      if (!token) {
        auth.clear();
        settings.setActiveUser(null);
        auth.setLoading(false);
        return;
      }

      if (storedUser) {
        auth.setAuth(token, storedUser);
        settings.setActiveUser(storedUser.id);
        auth.setLoading(false);
      }

      try {
        const refresh = captureSessionToken();
        const { data, error } = await authClient.getSession({
          fetchOptions: { onSuccess: refresh.onSuccess },
        });
        if (!isMounted || !(await isStillCurrent(token, refresh.token))) return;
        if (error) {
          if (error.status === 401) await signOutLocally();
          // Any other status (5xx, 429): keep the stored session.
        } else if (!data) {
          // Better Auth answers 200 `null` for an unknown or expired token.
          await signOutLocally();
        } else {
          await applySession((await getAuthToken()) ?? token, toAuthUser(data.user));
        }
      } catch {
        // Network failure: stay signed in with what storage gave us.
      } finally {
        if (isMounted && !storedUser) useAuthStore.getState().setLoading(false);
      }
    };

    restore().catch((error) => {
      console.error('Failed to restore session:', error);
      if (isMounted) useAuthStore.getState().setLoading(false);
    });

    return () => {
      isMounted = false;
      setUnauthorizedHandler(null);
    };
  }, []);
};
