import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthProviders } from '@/hooks/useAuthProviders';
import { queryKeys } from '@/lib/queryKeys';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
let client: QueryClient;

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  // gcTime Infinity: no garbage-collection timer after unmount keeps Jest alive.
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
});
afterEach(() => client.clear());

const renderProviders = () =>
  renderHook(() => useAuthProviders(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

/** Waits until the query has settled (success or error), then returns the hook's value. */
async function settled(result: { current: unknown }) {
  await waitFor(() => {
    const state = client.getQueryState(queryKeys.auth.providers());
    expect(state?.status).not.toBe('pending');
  });
  return result.current;
}

describe('useAuthProviders', () => {
  it('offers Google when the API lists it', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { providers: ['google'] }));
    const { result } = renderProviders();
    expect(result.current).toEqual([]); // hidden until the API answers
    expect(await settled(result)).toEqual(['google']);
    expect(fetchMock.mock.calls[0]![0]).toBe(`${API_URL}/v1/auth/providers`);
  });

  it('offers nothing when the API has no provider configured', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { providers: [] }));
    const { result } = renderProviders();
    expect(await settled(result)).toEqual([]);
  });

  it('ignores providers the app does not know and malformed bodies', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { providers: ['github', 'google'] }));
    const first = renderProviders();
    expect(await settled(first.result)).toEqual(['google']);

    client.clear();
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { providers: 'google' }));
    const second = renderProviders();
    expect(await settled(second.result)).toEqual([]);
  });

  it.each([
    ['a server error', () => Promise.resolve(jsonResponse(500, { error: { code: 'X' } }))],
    ['an older API without the route', () => Promise.resolve(jsonResponse(404, {}))],
    ['a network failure', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('hides every provider on %s', async (_label, respond) => {
    fetchMock.mockImplementation(respond);
    const { result } = renderProviders();
    expect(await settled(result)).toEqual([]);
    expect(client.getQueryState(queryKeys.auth.providers())?.status).toBe('error');
  });
});
