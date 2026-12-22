/**
 * Single implementation of the trusted-origin rule (CORS now, auth redirects later).
 * Only http(s) entries apply here; custom schemes such as `eql://` are ignored.
 * `https://*.example.com` matches exactly one subdomain label.
 */
export function matchTrustedOrigin(origin: string, trustedOrigins: string[]): boolean {
  let candidate: URL;
  try {
    candidate = new URL(origin);
  } catch {
    return false;
  }
  if (candidate.protocol !== 'http:' && candidate.protocol !== 'https:') return false;
  // Origins carry no path/credentials; reject anything that is not a bare origin.
  if (candidate.origin !== origin) return false;

  for (const entry of trustedOrigins) {
    if (!/^https?:\/\//i.test(entry)) continue;
    if (!entry.includes('*')) {
      if (entry === origin) return true;
      continue;
    }
    const m = /^(https?:)\/\/\*\.([^/*]+)$/i.exec(entry);
    if (!m || m[1] !== candidate.protocol) continue;
    const suffix = `.${m[2]!.toLowerCase()}`;
    const host = candidate.host.toLowerCase();
    if (!host.endsWith(suffix)) continue;
    const label = host.slice(0, host.length - suffix.length);
    if (label.length > 0 && !label.includes('.')) return true;
  }
  return false;
}
