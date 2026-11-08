import { createAuthClient } from 'better-auth/client';
import { emailOTPClient, oneTimeTokenClient } from 'better-auth/client/plugins';
import { API_URL } from '@/lib/api/http';
import { getAuthToken, setAuthToken } from '@/lib/authStorage';

/**
 * Better Auth client for the API's `/api/auth/*` routes.
 *
 * Sessions are bearer tokens, never cookies (`credentials: 'omit'`): the staging web app and
 * API are on different sites, where browsers drop cookies set by a `fetch`. The server's
 * bearer plugin returns the session token in the `set-auth-token` response header on every
 * response that creates or refreshes a session; we store it from there.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [emailOTPClient(), oneTimeTokenClient()],
  fetchOptions: {
    credentials: 'omit',
    auth: {
      type: 'Bearer',
      token: async () => (await getAuthToken()) ?? undefined,
    },
    onSuccess: async (context) => {
      const token = context.response.headers.get('set-auth-token');
      if (token) await setAuthToken(token);
    },
  },
});
