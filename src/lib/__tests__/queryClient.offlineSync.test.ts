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
});
