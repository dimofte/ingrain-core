import fs from 'fs';
import path from 'path';

describe('Cloudflare Pages configuration', () => {
  const headersPath = path.join(process.cwd(), 'public', '_headers');
  const redirectsPath = path.join(process.cwd(), 'public', '_redirects');

  it('defines Cloudflare security and cache headers', () => {
    expect(fs.existsSync(headersPath)).toBe(true);
    const content = fs.readFileSync(headersPath, 'utf-8');

    expect(content.includes('X-Frame-Options: DENY')).toBe(true);
    expect(content.includes('Content-Security-Policy:')).toBe(true);
    expect(
      content.includes("connect-src 'self' https://api.example.com https://api-staging.example.com")
    ).toBe(true);
    expect(content.includes('supabase.co')).toBe(false);
    expect(content.includes('Cache-Control: public, max-age=31536000, immutable')).toBe(true);
    expect(content.includes('Cache-Control: public, max-age=0, must-revalidate')).toBe(true);
  });

  // Turnstile loads api.js from challenges.cloudflare.com and renders the challenge in an
  // iframe from the same origin. Drop either directive and captcha-gated auth fails in
  // production with "verification failed" — with nothing wrong in the app code.
  it('allows Cloudflare Turnstile in the CSP', () => {
    const csp = fs
      .readFileSync(headersPath, 'utf-8')
      .split('\n')
      .find((line) => line.includes('Content-Security-Policy:'));

    expect(csp).toBeDefined();
    const directive = (name: string) =>
      csp!
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name} `));

    expect(directive('script-src')).toContain('https://challenges.cloudflare.com');
    expect(directive('frame-src')).toContain('https://challenges.cloudflare.com');
    // The interactive challenge — the one a visitor has to click — calls back to
    // challenges.cloudflare.com from api.js in the PARENT page, not from the iframe.
    // Without this the widget still auto-passes for visitors Cloudflare clears silently,
    // so the breakage looks random: same browser, one page fine, the next stuck on
    // Turnstile error 600010.
    expect(directive('connect-src')).toContain('https://challenges.cloudflare.com');
  });

  it('configures SPA fallback redirects', () => {
    expect(fs.existsSync(redirectsPath)).toBe(true);
    const content = fs.readFileSync(redirectsPath, 'utf-8');

    expect(content.includes('/* /index.html 200')).toBe(true);
  });
});
