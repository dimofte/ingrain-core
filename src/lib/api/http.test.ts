import { apiFetch, ApiError, isClientError, setUnauthorizedHandler } from './http';
import { clearAuthStorage, setAuthToken } from '@/lib/authStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const jsonResponse = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

beforeEach(async () => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  setUnauthorizedHandler(null);
  await clearAuthStorage();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('apiFetch', () => {
  it('attaches the stored bearer token and resolves the URL against the API base', async () => {
    await setAuthToken('tok-123');
    fetchMock.mockResolvedValue(jsonResponse(200, [{ id: 'a' }]));

    const { data } = await apiFetch<{ id: string }[]>('/v1/sections', {
      query: { courseId: 'c1', skip: undefined, limit: 2 },
    });

    expect(data).toEqual([{ id: 'a' }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/v1/sections?courseId=c1&limit=2`);
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
  });

  it('sends no Authorization header when signed out', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await apiFetch('/v1/me');
    expect(new Headers(fetchMock.mock.calls[0][1].headers).has('Authorization')).toBe(false);
  });

  it('sends a JSON body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiFetch('/v1/feedback', { method: 'POST', body: { comment: 'hi' } });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"comment":"hi"}');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
  });

  it('exposes response headers such as X-Total-Count', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [], { 'X-Total-Count': '7' }));
    const { headers } = await apiFetch('/v1/me/mistakes/eligible');
    expect(headers.get('X-Total-Count')).toBe('7');
  });

  it('returns undefined data for 204 without parsing a body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const { data } = await apiFetch('/v1/me/quests/q1/add', { method: 'POST' });
    expect(data).toBeUndefined();
  });

  it('wraps a 2xx with a non-JSON body in a BAD_RESPONSE ApiError', async () => {
    fetchMock.mockResolvedValue(new Response('<html>proxy</html>', { status: 200 }));
    const error = await apiFetch('/v1/me').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 200, code: 'BAD_RESPONSE' });
  });

  it('throws ApiError with the code from the error body', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        error: { code: 'QUEST_CAP_REACHED', message: 'active quest cap reached' },
      })
    );
    const error = await apiFetch('/v1/me/quests/q1/add', { method: 'POST' }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'QUEST_CAP_REACHED',
      message: 'active quest cap reached',
    });
    expect(isClientError(error)).toBe(true);
  });

  it('falls back to HTTP_<status> when the error body has no code', async () => {
    fetchMock.mockResolvedValue(new Response('Bad Gateway', { status: 502 }));
    const error = await apiFetch('/v1/me').catch((e) => e);
    expect(error).toMatchObject({ status: 502, code: 'HTTP_502' });
    expect(isClientError(error)).toBe(false);
  });

  it('calls onUnauthorized once on 401 and throws', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(
      jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } })
    );

    const error = await apiFetch('/v1/me').catch((e) => e);

    expect(error).toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('calls onUnauthorized once for concurrent 401s while it is still running', async () => {
    let finish: () => void = () => {};
    const onUnauthorized = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockImplementation(async () => jsonResponse(401, {}));

    await Promise.all([apiFetch('/v1/me').catch(() => {}), apiFetch('/v1/me').catch(() => {})]);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    finish();
    await Promise.resolve();
    await Promise.resolve();
    await apiFetch('/v1/me').catch(() => {});
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
  });

  it('maps a fetch rejection to a NETWORK error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    const error = await apiFetch('/v1/me').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: 'NETWORK' });
    expect(isClientError(error)).toBe(false);
  });

  it('times out a request that never settles as a NETWORK error', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          );
        })
    );

    const pending = apiFetch('/v1/me').catch((e) => e);
    // Let apiFetch read the token and call fetch before advancing the clock.
    await jest.advanceTimersByTimeAsync(15_000);

    expect(await pending).toMatchObject({ status: 0, code: 'NETWORK' });
  });
});

describe('isClientError', () => {
  it('is false for non-ApiError values', () => {
    expect(isClientError(new Error('x'))).toBe(false);
    expect(isClientError({ status: 404 })).toBe(false);
  });
});
