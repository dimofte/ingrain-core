jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { hydrate, onlineManager, QueryClient, type MutationState } from '@tanstack/react-query';
import {
  PERSIST_MAX_AGE,
  persistOptions,
  resumeQueuedMutations,
  saveNow,
  shouldPersistMutation,
  watchForImmediateSave,
} from '@/lib/queryPersistence';
import { REACT_QUERY_CACHE_KEY } from '@/lib/storageKeys';

const KEY = ['mutations', 'testWrite'] as const;
const SCOPE = { id: 'offline-sync' };

const pendingState = (variables: unknown, isPaused: boolean): MutationState => ({
  context: undefined,
  data: undefined,
  error: null,
  failureCount: 0,
  failureReason: null,
  isPaused,
  status: 'pending',
  variables,
  submittedAt: Date.now(),
});

const stored = async () => {
  const raw = await AsyncStorage.getItem(REACT_QUERY_CACHE_KEY);
  return raw ? JSON.parse(raw) : null;
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('queryPersistence', () => {
  let client: QueryClient;

  beforeEach(async () => {
    await AsyncStorage.clear();
    client = new QueryClient();
    onlineManager.setOnline(true);
  });

  afterEach(() => {
    client.clear();
    onlineManager.setOnline(true);
  });

  it('keeps the persisted cache for 72 hours', () => {
    expect(PERSIST_MAX_AGE).toBe(72 * 60 * 60 * 1000);
    expect(persistOptions.maxAge).toBe(PERSIST_MAX_AGE);
  });

  describe('shouldPersistMutation', () => {
    const build = (mutationKey: readonly unknown[] | undefined, state: MutationState) =>
      client.getMutationCache().build(client, { mutationKey }, state);

    it('persists pending keyed writes, paused or in flight', () => {
      expect(shouldPersistMutation(build(KEY, pendingState({}, true)))).toBe(true);
      expect(shouldPersistMutation(build(KEY, pendingState({}, false)))).toBe(true);
    });

    it('drops a write queued longer than the persist max age', () => {
      const old = { ...pendingState({}, true), submittedAt: Date.now() - PERSIST_MAX_AGE - 1 };
      expect(shouldPersistMutation(build(KEY, old))).toBe(false);
    });

    it('skips settled writes and writes without a registered default', () => {
      const done: MutationState = { ...pendingState({}, false), status: 'success' };
      expect(shouldPersistMutation(build(KEY, done))).toBe(false);
      expect(shouldPersistMutation(build(['feedback'], pendingState({}, true)))).toBe(false);
      expect(shouldPersistMutation(build(undefined, pendingState({}, true)))).toBe(false);
    });
  });

  it('saveNow writes a queued write to storage at once', async () => {
    client.getMutationCache().build(client, { mutationKey: KEY }, pendingState({ n: 1 }, false));
    await saveNow(client);
    const saved = await stored();
    expect(saved.clientState.mutations).toHaveLength(1);
    expect(saved.clientState.mutations[0].state.variables).toEqual({ n: 1 });
  });

  it('saves a write queued offline without waiting for the throttle', async () => {
    const stop = watchForImmediateSave(client);
    try {
      onlineManager.setOnline(false);
      client.setMutationDefaults(KEY, { mutationFn: () => Promise.resolve() });
      void client
        .getMutationCache()
        .build(client, { mutationKey: KEY })
        .execute({ n: 2 })
        .catch(() => undefined);
      await flush();
      await flush();
      const saved = await stored();
      expect(saved.clientState.mutations).toHaveLength(1);
      expect(saved.clientState.mutations[0].state.isPaused).toBe(true);
    } finally {
      stop();
    }
  });

  it('resumes restored writes, in flight or paused, one at a time and in order', async () => {
    const calls: string[] = [];
    const release: Record<string, () => void> = {};
    client.setMutationDefaults(KEY, {
      scope: SCOPE,
      mutationFn: (v: { id: string }) =>
        new Promise<void>((resolve) => {
          calls.push(v.id);
          release[v.id] = resolve;
        }),
    });
    hydrate(client, {
      queries: [],
      mutations: [
        { mutationKey: KEY, scope: SCOPE, state: pendingState({ id: 'a' }, false) },
        { mutationKey: KEY, scope: SCOPE, state: pendingState({ id: 'b' }, true) },
      ],
    });

    const done = resumeQueuedMutations(client);
    await flush();
    expect(calls).toEqual(['a']);

    release.a!();
    await flush();
    await flush();
    expect(calls).toEqual(['a', 'b']);

    release.b!();
    await done;
    expect(
      client
        .getMutationCache()
        .getAll()
        .map((m) => m.state.status)
    ).toEqual(['success', 'success']);
  });
});
