import { matchTrustedOrigin } from './origins.js';

const NATIVE_PREFIX = 'eql://';

/**
 * Where the OAuth routes may send the browser back to.
 * http(s): the URL's origin must pass the trusted-origin rule (incl. the one-label wildcard).
 * Native: any `eql://` URL. Everything else (relative, protocol-relative, javascript:, …) is refused.
 */
export function isAllowedRedirect(url: string, trustedOrigins: string[]): boolean {
  if (url.startsWith(NATIVE_PREFIX)) return true;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  return matchTrustedOrigin(parsed.origin, trustedOrigins);
}
