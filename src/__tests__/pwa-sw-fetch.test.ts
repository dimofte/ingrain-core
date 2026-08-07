import fs from 'fs';
import path from 'path';
import vm from 'vm';

/**
 * Behavioral tests for the service worker fetch handler.
 *
 * These guard the boot-hang regression: a failed asset fetch (e.g. a font
 * hitting net::ERR_CACHE_MISS) must NOT be turned into a fake empty 503
 * response, because loaders (FontFace / dynamic import) accept that as
 * "loaded but broken" and wedge app boot on the splash spinner forever.
 */
function loadFetchHandler() {
  const src = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf-8');

  const cacheStore = { put: jest.fn(async () => undefined), match: jest.fn(async () => undefined) };
  const fetchMock = jest.fn();

  class FakeResponse {
    body: unknown;
    status: number;
    ok: boolean;
    type: string;
    headers: unknown;
    constructor(body?: unknown, init?: { status?: number; headers?: unknown }) {
      this.body = body;
      this.status = init?.status ?? 200;
      this.ok = this.status >= 200 && this.status < 300;
      this.type = 'default';
      this.headers = init?.headers;
    }
    clone() {
      return this;
    }
    static error() {
      const r = new FakeResponse('', { status: 0 });
      r.type = 'error';
      r.ok = false;
      return r;
    }
  }

  const handlers: Record<string, (event: unknown) => void> = {};
  const sandbox = {
    self: {
      addEventListener: (type: string, cb: (event: unknown) => void) => {
        handlers[type] = cb;
      },
      location: { origin: 'https://app.test' },
      skipWaiting: () => undefined,
      clients: { claim: () => undefined },
    },
    caches: { open: async () => cacheStore },
    fetch: fetchMock,
    Response: FakeResponse,
    URL,
    console,
  };

  vm.runInNewContext(src, sandbox);

  function dispatch(request: { url: string; mode?: string; cache?: string }) {
    let responded: unknown;
    let respondWithCalled = false;
    const event = {
      request: { mode: 'no-cors', cache: 'default', ...request },
      respondWith: (p: unknown) => {
        respondWithCalled = true;
        responded = p;
      },
      waitUntil: () => undefined,
    };
    handlers.fetch(event);
    return {
      responded: responded as Promise<InstanceType<typeof FakeResponse>>,
      respondWithCalled,
    };
  }

  return { dispatch, cacheStore, fetchMock, FakeResponse };
}

describe('service worker fetch handler', () => {
  it('does not poison a failed font fetch with an empty 503 body', async () => {
    const { dispatch, fetchMock } = loadFetchHandler();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch')); // simulates net::ERR_CACHE_MISS

    const { responded } = dispatch({ url: 'https://app.test/assets/Inter_400Regular.abc123.ttf' });
    const res = await responded;

    // Must surface a genuine network error, never a 200/503 with an empty body
    // that a font/script loader would silently accept and hang on.
    expect(res.type).toBe('error');
    expect(res.ok).toBe(false);
    expect(res.status).not.toBe(503);
  });

  it('caches successful font (.ttf) responses so they survive flaky networks', async () => {
    const { dispatch, fetchMock, cacheStore, FakeResponse } = loadFetchHandler();
    fetchMock.mockResolvedValue(new FakeResponse('FONTDATA', { status: 200 }));

    const { responded } = dispatch({ url: 'https://app.test/assets/Inter_400Regular.abc123.ttf' });
    await responded;

    expect(cacheStore.put).toHaveBeenCalledTimes(1);
  });

  it('passes through only-if-cached cross-origin-mode requests (avoids ERR_CACHE_MISS)', () => {
    const { dispatch, fetchMock } = loadFetchHandler();

    const { respondWithCalled } = dispatch({
      url: 'https://app.test/assets/chunk.js',
      cache: 'only-if-cached',
      mode: 'no-cors',
    });

    // The SW must NOT intercept these; re-fetching them throws net::ERR_CACHE_MISS.
    expect(respondWithCalled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
