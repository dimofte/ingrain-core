/**
 * Centralized storage keys for auth, query cache, and other persisted data.
 *
 * These keys ensure consistent storage access across the app and prevent
 * conflicts between different storage systems (auth session, React Query cache, etc.)
 */

/**
 * Legacy Supabase auth session storage key.
 * Kept only for `e2e/global-setup.ts` until it moves to the API's bearer token.
 */
export const SUPABASE_AUTH_STORAGE_KEY = 'eql-auth';

/** Bearer session token from the API (`set-auth-token` response header), raw string. */
export const AUTH_TOKEN_STORAGE_KEY = 'eql-auth-token';

/**
 * Signed-in `AuthUser` as JSON. Persisted so a cold start can restore the session
 * (and the user id that keys every query) from storage without the network.
 */
export const AUTH_USER_STORAGE_KEY = 'eql-auth-user';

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
