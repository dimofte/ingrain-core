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
 * Onboarding completion flag key.
 * Used to track whether user has completed onboarding.
 */
export const ONBOARDING_COMPLETE_KEY = 'eql-onboarding-complete';
