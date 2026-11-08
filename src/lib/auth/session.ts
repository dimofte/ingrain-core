import { authClient } from './authClient';
import { getAuthToken, setAuthToken, setStoredUser } from '@/lib/authStorage';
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
 * Finish a sign-in: store the session token from THAT sign-in's response (the
 * `set-auth-token` header, else the body's session token), load the session, then persist
 * and publish its user. Any token already in storage is replaced, never preferred.
 *
 * Throws when there is no token or the session cannot be loaded.
 */
export const establishSession = async (
  freshToken: string | null | undefined
): Promise<AuthUser> => {
  if (!freshToken) throw new Error('No session token returned by the server.');
  await setAuthToken(freshToken);

  const { data, error } = await authClient.getSession({
    fetchOptions: { auth: { type: 'Bearer', token: freshToken } },
  });
  if (error || !data) {
    throw new Error(error?.message || 'Failed to load the session.');
  }

  const user = toAuthUser(data.user);
  // get-session may refresh the token (the client hook replaces the stored one).
  await applySession((await getAuthToken()) ?? freshToken, user);
  return user;
};
