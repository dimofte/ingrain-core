import { AppState } from 'react-native';
import type { Mutation, QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
  persistQueryClientSave,
  type PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REACT_QUERY_CACHE_KEY } from './storageKeys';

/**
 * How long a persisted cache (and the offline writes queued in it) survives a closed app.
 * Query `gcTime` must be at least this, or restored data is collected first.
 */
export const PERSIST_MAX_AGE = 1000 * 60 * 60 * 72; // 72 hours

// Bump the buster when persisted data (cache shapes, queued mutation variables) stops
// matching the API: a mismatched cache, incl. queued mutations, is dropped.
// Change the value to drop caches that an older version of the app saved.
const BUSTER = 'api-v1';

/**
 * Persist every pending write that has a registered default (`['mutations', …]` keys, see
 * `queryKeys.mutations`), not only paused ones: a write in flight or in retry back-off when
 * the app is killed must also resume. Re-sending is safe — lesson completion is idempotent
 * server-side, quest actions carry an `Idempotency-Key`. Writes without a default have no
 * `mutationFn` after a restore, so they are never persisted. A write queued more than
 * `PERSIST_MAX_AGE` ago is dropped.
 */
export const shouldPersistMutation = (mutation: Mutation<unknown, Error, unknown>): boolean =>
  mutation.state.status === 'pending' &&
  mutation.options.mutationKey?.[0] === 'mutations' &&
  // `maxAge` counts from the last save, which every save refreshes: bound the write's own
  // age too, so a re-send never outlives the server's 7-day idempotency key.
  Date.now() - mutation.state.submittedAt <= PERSIST_MAX_AGE;

const dehydrateOptions = { shouldDehydrateMutation: shouldPersistMutation };

/** Cache changes are written at most every 3s (the whole cache is serialized each time). */
const throttledPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: REACT_QUERY_CACHE_KEY,
  throttleTime: 3000,
});

/** Same storage key, no throttle: for writes that must not wait (see `saveNow`). */
const immediatePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: REACT_QUERY_CACHE_KEY,
  throttleTime: 0,
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: throttledPersister,
  buster: BUSTER,
  maxAge: PERSIST_MAX_AGE,
  dehydrateOptions,
};

/** Writes the cache, incl. queued writes, to storage now. */
export const saveNow = (client: QueryClient): Promise<void> =>
  persistQueryClientSave({
    queryClient: client,
    persister: immediatePersister,
    buster: BUSTER,
    dehydrateOptions,
  });

/**
 * Saves at once — not after the 3s throttle — when a write is queued or paused (after its
 * optimistic `onMutate`, which dispatches `pending` again with its context) and when the app
 * leaves the foreground, so a kill right after an action loses nothing. Returns a cleanup.
 */
export function watchForImmediateSave(client: QueryClient): () => void {
  const unsubscribe = client.getMutationCache().subscribe((event) => {
    if (
      event.type === 'updated' &&
      (event.action.type === 'pending' || event.action.type === 'pause') &&
      shouldPersistMutation(event.mutation)
    ) {
      void saveNow(client);
    }
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') void saveNow(client);
  });
  return () => {
    unsubscribe();
    appState.remove();
  };
}

/**
 * After a restore, resume every queued write: paused ones and ones that were in flight when
 * the app was killed (restored as pending but not paused, which `resumePausedMutations`
 * skips). Writes in one scope still run one at a time, in order: `MutationCache.canRun`
 * pauses all but the first, and each finished write continues the next.
 */
export function resumeQueuedMutations(client: QueryClient): Promise<unknown> {
  const queued = client
    .getMutationCache()
    .getAll()
    .filter((m) => m.state.status === 'pending');
  return Promise.all(queued.map((m) => m.continue().catch(() => undefined)));
}
