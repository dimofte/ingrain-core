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
 * response that creates or refreshes a session.
 *
 * Sign-in flows take the token from their own response (`captureSessionToken`) and store it
 * via `establishSession`. The global hook below only REPLACES a token that is still stored
 * (a refresh): it never writes one back after a logout that raced an in-flight request.
 */
const SESSION_TOKEN_HEADER = 'set-auth-token';

/**
 * Per-request capture of the `set-auth-token` header. Pass `onSuccess` in the request's fetch
 * options, then read `token` after the request settles.
 */
export const captureSessionToken = () => {
  let token: string | null = null;
  return {
    onSuccess: (context: { response: Response }) => {
      token = context.response.headers.get(SESSION_TOKEN_HEADER) ?? token;
    },
    get token(): string | null {
      return token;
    },
  };
};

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
      const token = context.response.headers.get(SESSION_TOKEN_HEADER);
      if (token && (await getAuthToken())) await setAuthToken(token);
    },
  },
});
