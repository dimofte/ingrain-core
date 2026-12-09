import { useQuery } from '@tanstack/react-query';
import { fetchAuthProviders } from '@/lib/api/authProviders';
import type { OAuthProvider } from '@/lib/auth/oauth';
import { queryKeys } from '@/lib/queryKeys';

const NONE: OAuthProvider[] = [];

/**
 * OAuth providers to offer on the auth screen. Empty until the API answers and whenever it
 * fails, so a provider the API cannot start (e.g. Google without a client) is never shown.
 * The list is cached (and persisted with the query cache); a cached answer older than five
 * minutes is refreshed when the screen mounts.
 */
export function useAuthProviders(): OAuthProvider[] {
  const { data } = useQuery({
    queryKey: queryKeys.auth.providers(),
    queryFn: fetchAuthProviders,
    staleTime: 5 * 60 * 1000,
  });
  return data ?? NONE;
}
