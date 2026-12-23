/** Direct API access for E2E test setup (Node `fetch`, outside the browser). */

/** API base URL without a trailing slash (same variable the web build inlines). */
export const apiUrl = (): string =>
  (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

/**
 * Call the API as the local profile. Throws on a non-2xx answer; resolves with the parsed
 * JSON body, or `undefined` for an empty (204) response.
 */
export async function apiFetch<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const response = await fetch(`${apiUrl()}${path}`, {
    method: init.method ?? 'GET',
    headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (!response.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${path} failed: HTTP ${response.status} ${await response.text()}`
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
