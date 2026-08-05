/**
 * Centralized storage keys for auth, query cache, and other persisted data.
 *
 * These keys ensure consistent storage access across the app and prevent
 * conflicts between different storage systems (Supabase auth, React Query cache, etc.)
 */

/**
 * Supabase auth session storage key.
 * Used by the custom storage adapter to persist auth tokens.
 */
export const SUPABASE_AUTH_STORAGE_KEY = 'eql-auth';

/**
 * React Query persisted cache key.
 * Used by AsyncStorage persister to store query cache data.
 */
export const REACT_QUERY_CACHE_KEY = 'eql-query-cache';

/**
 * Zustand persisted settings key.
 * Used by `stores/useSettingsStore.ts`.
 */
export const SETTINGS_STORAGE_KEY = 'eql-settings';

/**
 * Zustand persisted set of seen (unlock-acknowledged) quest ids.
 * Used by `stores/useSeenQuestsStore.ts` to drive the client-only unlock badge.
 */
export const SEEN_QUESTS_KEY = 'eql-seen-quests';

/**
 * Per-email OTP resend cooldown state.
 * Keyed by lowercased email so a page reload cannot reset the ladder.
 * Used by `lib/auth/otpCooldown.ts`.
 */
export const otpCooldownKey = (email: string): string =>
  `eql-otp-cooldown:${email.trim().toLowerCase()}`;
