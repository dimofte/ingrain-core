import { apiFetch } from '@/lib/api/http';
import type { OAuthProvider } from '@/lib/auth/oauth';

const KNOWN: readonly OAuthProvider[] = ['google', 'apple'];

/**
 * The OAuth providers the API has configured (`GET /v1/auth/providers`). A provider the app
 * does not know, or a malformed body, is dropped: the answer only ever hides buttons.
 */
export async function fetchAuthProviders(): Promise<OAuthProvider[]> {
  const { data } = await apiFetch<{ providers?: unknown }>('/v1/auth/providers');
  const listed = Array.isArray(data?.providers) ? data.providers : [];
  return KNOWN.filter((p) => listed.includes(p));
}
