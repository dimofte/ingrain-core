jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/lib/setupOnlineManager', () => ({ setupOnlineManager: jest.fn() }));
jest.mock('@/lib/api/lessons', () => ({ completeLesson: jest.fn() }));
jest.mock('@/lib/api/quests', () => ({
  addQuest: jest.fn(),
  pauseQuest: jest.fn(),
  archiveQuest: jest.fn(),
  unarchiveQuest: jest.fn(),
  repeatQuest: jest.fn(),
  logQuestRep: jest.fn(() => Promise.resolve()),
  undoLastRep: jest.fn(),
}));

import { logQuestRep } from '@/lib/api/quests';
import { OFFLINE_SYNC_SCOPE, queryClient } from '@/lib/queryClient';
import { PERSIST_MAX_AGE } from '@/lib/queryPersistence';
import { queryKeys } from '@/lib/queryKeys';

describe('offline sync defaults', () => {
  it('keeps query data as long as the persisted cache', () => {
    expect(queryClient.getDefaultOptions().queries?.gcTime).toBe(PERSIST_MAX_AGE);
  });

  it.each(Object.entries(queryKeys.mutations))(
    '%s runs in the shared offline-sync scope',
    (_name, key) => {
      expect(queryClient.getMutationDefaults(key()).scope).toEqual(OFFLINE_SYNC_SCOPE);
    }
  );

  it('sends the quest requestId as the idempotency key', async () => {
    const mutationFn = queryClient.getMutationDefaults(queryKeys.mutations.logQuestRep())
      .mutationFn as (v: unknown) => Promise<void>;
    await mutationFn({ userId: 'u1', questId: 'q1', requestId: 'r1' });
    expect(logQuestRep).toHaveBeenCalledWith('u1', 'q1', 'r1');
  });

  describe('quest refetch after success', () => {
    const pending = {
      context: undefined,
      data: undefined,
      error: null,
      failureCount: 0,
      failureReason: null,
      isPaused: true,
      status: 'pending' as const,
      variables: {},
      submittedAt: Date.now(),
    };
    const queue = (n: number) => {
      for (let i = 0; i < n; i++) {
        queryClient
          .getMutationCache()
          .build(queryClient, { mutationKey: queryKeys.mutations.logQuestRep() }, pending);
      }
    };
    const succeed = () =>
      (
        queryClient.getMutationDefaults(queryKeys.mutations.logQuestRep()).onSuccess as (
          ...a: unknown[]
        ) => void
      )(undefined, { userId: 'u1', questId: 'q1', requestId: 'r1' }, undefined, {});

    let invalidate: jest.SpyInstance;
    beforeEach(() => {
      queryClient.getMutationCache().clear();
      invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    });
    afterEach(() => {
      invalidate.mockRestore();
      queryClient.getMutationCache().clear();
    });

    it('waits while other writes are queued', () => {
      queue(2); // the settling write + one more
      succeed();
      expect(invalidate).not.toHaveBeenCalled();
    });

    it('refetches after the last queued write', () => {
      queue(1);
      succeed();
      expect(invalidate).toHaveBeenCalled();
    });
  });
});
