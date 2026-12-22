jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `uuid-${++n}` };
});

import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLogQuestRep } from '@/hooks/useQuests';
import { queryKeys } from '@/lib/queryKeys';

describe('quest mutation hooks', () => {
  it('give every user action its own requestId (mutate and mutateAsync)', async () => {
    const client = new QueryClient();
    const mutationFn = jest.fn(() => Promise.resolve());
    client.setMutationDefaults(queryKeys.mutations.logQuestRep(), { mutationFn });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useLogQuestRep(), { wrapper });

    await act(async () => {
      result.current.mutate({ userId: 'u1', questId: 'q1' });
      await result.current.mutateAsync({ userId: 'u1', questId: 'q1' });
    });

    const sent = mutationFn.mock.calls.map((call) => (call as unknown[])[0]);
    expect(sent).toEqual([
      { userId: 'u1', questId: 'q1', requestId: 'uuid-1' },
      { userId: 'u1', questId: 'q1', requestId: 'uuid-2' },
    ]);
    client.clear();
  });
});
