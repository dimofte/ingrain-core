import { getAuthToken } from '@/lib/authStorage';

/** Base URL of the eql API (no trailing slash). Expo inlines `EXPO_PUBLIC_*` at build time. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

if (__DEV__ && !API_URL) {
  console.warn('EXPO_PUBLIC_API_URL is not set: auth and data requests will fail.');
}

const REQUEST_TIMEOUT_MS = 15_000;

/**
 * A failed API call. `code` is the server's `error.code` (e.g. `QUEST_CAP_REACHED`), else
 * `HTTP_<status>`. Network failures and timeouts are `status: 0, code: 'NETWORK'`; a 2xx with
 * an unreadable body is `code: 'BAD_RESPONSE'`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** A 4xx answer: retrying the same request cannot succeed. */
export const isClientError = (error: unknown): boolean =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;

type UnauthorizedHandler = () => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let unauthorizedInFlight = false;

/**
 * Register what a `401` does (sign out). Concurrent 401s run it once: further calls are
 * ignored until the handler has settled.
 */
export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null): void => {
  unauthorizedHandler = handler;
};

const notifyUnauthorized = (): void => {
  if (!unauthorizedHandler || unauthorizedInFlight) return;
  unauthorizedInFlight = true;
  Promise.resolve()
    .then(unauthorizedHandler)
    .catch((error) => console.error('Sign-out after 401 failed:', error))
    .finally(() => {
      unauthorizedInFlight = false;
    });
};

export interface ApiRequest {
  method?: string;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
}

const buildUrl = (path: string, query?: ApiRequest['query']): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.append(key, String(value));
  }
  const search = params.toString();
  return `${API_URL}${path}${search ? `?${search}` : ''}`;
};

const readError = async (response: Response): Promise<ApiError> => {
  let code = `HTTP_${response.status}`;
  let message = response.statusText || code;
  try {
    const body: unknown = await response.json();
    const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
    if (typeof error?.code === 'string') code = error.code;
    if (typeof error?.message === 'string') message = error.message;
  } catch {
    // Not JSON (proxy error page, empty body): keep the HTTP_<status> fallback.
  }
  return new ApiError(response.status, code, message);
};

/**
 * Call the eql API with the stored bearer token. Resolves with the parsed JSON body
 * (`undefined` for an empty/204 response) and the response headers (e.g. `X-Total-Count`).
 */
export const apiFetch = async <T>(
  path: string,
  init: ApiRequest = {}
): Promise<{ data: T; headers: Headers }> => {
  const headers: Record<string, string> = { ...init.headers, Accept: 'application/json' };
  const token = await getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, init.query), {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const reason = controller.signal.aborted ? 'Request timed out' : 'Network request failed';
    throw new ApiError(
      0,
      'NETWORK',
      error instanceof Error ? `${reason}: ${error.message}` : reason
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const error = await readError(response);
    if (response.status === 401) notifyUnauthorized();
    throw error;
  }

  let data: T;
  try {
    const text = response.status === 204 ? '' : await response.text();
    data = (text ? JSON.parse(text) : undefined) as T;
  } catch (error) {
    // A 2xx that is not JSON (proxy page, truncated body): never leak a raw SyntaxError.
    throw new ApiError(
      response.status,
      'BAD_RESPONSE',
      error instanceof Error ? `Invalid response body: ${error.message}` : 'Invalid response body'
    );
  }
  return { data, headers: response.headers };
};
