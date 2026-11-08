import { authClient } from './authClient';
import { getAuthToken, setStoredUser } from '@/lib/authStorage';
import { useAuthStore, type AuthUser } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

/** Narrow a Better Auth user to the fields the app keeps (an empty name becomes null). */
export const toAuthUser = (user: {
  id: string;
  email: string;
  name?: string | null;
}): AuthUser => ({
  id: user.id,
  email: user.email,
  name: user.name?.trim() ? user.name : null,
});

/** Persist the signed-in user and publish the session to the in-memory stores. */
export const applySession = async (token: string, user: AuthUser): Promise<void> => {
  await setStoredUser(user);
  useAuthStore.getState().setAuth(token, user);
  useSettingsStore.getState().setActiveUser(user.id);
};

/**
 * Finish a sign-in whose response already stored the bearer token (`set-auth-token`):
 * load the session, then persist and publish its user. `fallbackToken` is the session token
 * from the sign-in response body, used only if the header was missing.
 *
 * Throws when the session cannot be loaded.
 */
export const establishSession = async (fallbackToken?: string): Promise<AuthUser> => {
  const token = (await getAuthToken()) ?? fallbackToken;
  if (!token) throw new Error('No session token returned by the server.');

  const { data, error } = await authClient.getSession({
    fetchOptions: { auth: { type: 'Bearer', token } },
  });
  if (error || !data) {
    throw new Error(error?.message || 'Failed to load the session.');
  }

  const user = toAuthUser(data.user);
  // get-session may refresh the token (new `set-auth-token`); prefer what is stored now.
  await applySession((await getAuthToken()) ?? token, user);
  return user;
};
