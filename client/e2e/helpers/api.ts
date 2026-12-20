/**
 * Direct API access for E2E test setup (Node `fetch`, outside the browser).
 *
 * Signs in with the seeded E2E user through the API's email+password route (enabled only
 * locally and in CI via `ENABLE_PASSWORD_LOGIN=true`) and calls `/v1/*` with the bearer token.
 */

/**
 * API base URL without a trailing slash (same variable the web build inlines). Read on each
 * call, so env loaded after import (dotenv in global setup) still applies.
 */
export const apiUrl = (): string =>
  (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

/**
 * Captcha is enabled on sign-in. Local and CI APIs run with Turnstile's always-passing
 * test secret, which accepts any token; this breaks against an API with a real secret.
 */
const CAPTCHA_BYPASS_TOKEN = 'dev-bypass';

/**
 * Better Auth rejects a browser-like request (Node `fetch` sends `Sec-Fetch-Mode`) without an
 * `Origin`. Sign in as the web app under test would: from Playwright's `baseURL`, which is in
 * the API's `TRUSTED_ORIGINS`.
 */
const APP_ORIGIN = 'http://127.0.0.1:8081';

export interface ApiSession {
  token: string;
  user: { id: string; email: string; name: string | null };
}

/** Sign in with email + password; the bearer token comes from the `set-auth-token` header. */
export async function apiSignIn(
  email = process.env.E2E_TEST_EMAIL,
  password = process.env.E2E_TEST_PASSWORD
): Promise<ApiSession> {
  if (!email || !password) {
    throw new Error('E2E_TEST_EMAIL and E2E_TEST_PASSWORD must be set');
  }

  const response = await fetch(`${apiUrl()}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: APP_ORIGIN,
      'x-captcha-response': CAPTCHA_BYPASS_TOKEN,
    },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error(`Sign-in failed: HTTP ${response.status} ${await response.text()}`);
  }

  const token = response.headers.get('set-auth-token');
  const body = (await response.json()) as {
    user?: { id: string; email: string; name?: string | null };
  };
  if (!token || !body.user) {
    throw new Error('Sign-in failed: no set-auth-token header or user in the response');
  }

  const { id, email: userEmail, name } = body.user;
  return { token, user: { id, email: userEmail, name: name || null } };
}

/**
 * Call the API with a bearer token. Throws on a non-2xx answer; resolves with the parsed
 * JSON body, or `undefined` for an empty (204) response.
 */
export async function apiFetch<T = unknown>(
  token: string,
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const response = await fetch(`${apiUrl()}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (!response.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${path} failed: HTTP ${response.status} ${await response.text()}`
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
