/**
 * Pure helpers for OAuth provider matching during the auth callback.
 * Kept free of side-effectful imports (e.g. the Supabase client) so they are unit-testable.
 */

export const normalizeProvider = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  return normalized;
};

export const isMeaningfulProvider = (provider: string | null): provider is string =>
  !!provider && provider !== 'unknown';

/**
 * True when `providerNormalized` is one of the auth identities already linked to the
 * signed-in user. A linked account (e.g. email + google on the same user) can sign in
 * with any of its linked providers, so this must NOT be treated as a provider mismatch.
 */
export const isProviderLinkedToUser = (
  providerNormalized: string | null,
  identities: { provider?: string | null }[] | null | undefined
): boolean => {
  if (!providerNormalized) return false;
  return (identities ?? []).some(
    (identity) => normalizeProvider(identity?.provider) === providerNormalized
  );
};
