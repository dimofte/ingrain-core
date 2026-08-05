/**
 * Pure helpers for OAuth provider handling during the auth callback.
 * Kept free of side-effectful imports (e.g. the Supabase client) so they are unit-testable.
 */

export const normalizeProvider = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  return normalized;
};

