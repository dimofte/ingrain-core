/**
 * Storage keys for the query cache and other persisted data.
 *
 * One place for all keys prevents conflicts between them.
 */

/**
 * React Query persisted cache key.
 * Used by AsyncStorage persister to store query cache data.
 */
export const REACT_QUERY_CACHE_KEY = 'ingrain-query-cache';

/**
 * Zustand persisted settings key.
 * Used by `stores/useSettingsStore.ts`.
 */
export const SETTINGS_STORAGE_KEY = 'ingrain-settings';

/**
 * Zustand persisted set of seen (unlock-acknowledged) quest ids.
 * Used by `stores/useSeenQuestsStore.ts` to drive the client-only unlock badge.
 */
export const SEEN_QUESTS_KEY = 'ingrain-seen-quests';
