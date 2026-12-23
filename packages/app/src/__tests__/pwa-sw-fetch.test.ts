import fs from 'fs';
import path from 'path';
import vm from 'vm';

// The PWA files belong to the host app; the example is the reference.
const exampleDir = path.join(process.cwd(), '..', '..', 'example', 'app');

/**
 * Behavioral tests for the service worker fetch handler: a failed asset fetch
 * must surface as a real network error (not a fake empty 503), and only real
 * assets may enter Cache Storage, which is served cache-first forever.
 */
function loadFetchHandler() {
  const src = fs.readFileSync(path.join(exampleDir, 'public', 'sw.js'), 'utf-8');

  const cacheStore = { put: jest.fn(async () => undefined), match: jest.fn(async () => undefined) };
  const fetchMock = jest.fn();

  class FakeResponse {
    body: unknown;
    status: number;
    ok: boolean;
    type: string;
    headers: { get: (name: string) => string | null };
    constructor(body?: unknown, init?: { status?: number; headers?: Record<string, string> }) {
      this.body = body;
      this.status = init?.status ?? 200;
      this.ok = this.status >= 200 && this.status < 300;
      this.type = 'default';
      const headers = init?.headers ?? {};
      this.headers = { get: (name) => headers[name.toLowerCase()] ?? null };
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
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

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
    fetchMock.mockResolvedValue(
      new FakeResponse('FONTDATA', { status: 200, headers: { 'content-type': 'font/ttf' } })
    );

    const { responded } = dispatch({ url: 'https://app.test/assets/Inter_400Regular.abc123.ttf' });
    await responded;

    expect(cacheStore.put).toHaveBeenCalledTimes(1);
  });

  it('does not cache the SPA fallback (index.html, 200) served for a missing asset', async () => {
    const { dispatch, fetchMock, cacheStore, FakeResponse } = loadFetchHandler();
    const fallback = new FakeResponse('<!DOCTYPE html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
    fetchMock.mockResolvedValue(fallback);

    const { responded } = dispatch({ url: 'https://app.test/assets/Inter_400Regular.abc123.ttf' });
    const res = await responded;

    // Passed through once, but never stored: cache-first would serve it forever.
    expect(res).toBe(fallback);
    expect(cacheStore.put).not.toHaveBeenCalled();
  });

  it('passes through only-if-cached requests whose mode is not same-origin (DevTools)', () => {
    const { dispatch, fetchMock } = loadFetchHandler();

    const { respondWithCalled } = dispatch({
      url: 'https://app.test/assets/chunk.js',
      cache: 'only-if-cached',
      mode: 'no-cors',
    });

    // The SW must NOT intercept these; fetch() throws a TypeError on them.
    expect(respondWithCalled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
