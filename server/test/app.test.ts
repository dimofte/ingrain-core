import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { matchTrustedOrigin } from '../src/auth/origins.js';
import { loadConfig } from '../src/config.js';
import { AppError } from '../src/http/errors.js';
import { z } from 'zod';
import { testApp } from './helpers.js';

const valid = {
  DATABASE_URL: 'postgres://postgres:postgres@localhost:55432/eql',
  BETTER_AUTH_SECRET: 'x'.repeat(40),
};

const prodSmtp = {
  SMTP_HOST: 'smtp.resend.com',
  SMTP_PORT: '465',
  SMTP_USER: 'resend',
  SMTP_PASS: 're_test',
};

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('health', () => {
  // Nothing listens on port 1: connections are refused at once.
  const noDb = { databaseUrl: 'postgres://postgres:postgres@127.0.0.1:1/eql' };

  it('GET /health returns ok when the database answers', async () => {
    app = await testApp();
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('GET /health returns 503 DB_UNAVAILABLE without a database', async () => {
    app = await testApp(noDb);
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('DB_UNAVAILABLE');
  });

  it('GET /live returns ok without a database', async () => {
    app = await testApp(noDb);
    const res = await app.inject({ method: 'GET', url: '/live' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
});

describe('loadConfig', () => {
  it('rejects password login in production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', ENABLE_PASSWORD_LOGIN: 'true', ...valid })
    ).toThrow(/password login.*production/i);
  });

  it('requires DATABASE_URL', () => {
    expect(() => loadConfig({ NODE_ENV: 'development' })).toThrow();
  });

  it('requires a 32+ char secret in production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', ...valid, BETTER_AUTH_SECRET: 'short' })
    ).toThrow();
  });

  it('rejects disabled rate limiting in production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', RATE_LIMIT_ENABLED: 'false', ...valid })
    ).toThrow(/rate limit.*production/i);
  });

  it('requires CLIENT_IP_HEADER in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', ...valid })).toThrow(
      /CLIENT_IP_HEADER.*production/
    );
    expect(() => loadConfig({ NODE_ENV: 'production', CLIENT_IP_HEADER: '  ', ...valid })).toThrow(
      /CLIENT_IP_HEADER/
    );
  });

  it('refuses a Turnstile verify URL override in production', () => {
    expect(() =>
      loadConfig({
        NODE_ENV: 'production',
        CLIENT_IP_HEADER: 'x-real-ip',
        TURNSTILE_VERIFY_URL: 'http://127.0.0.1:1/verify',
        ...valid,
        ...prodSmtp,
      })
    ).toThrow(/TURNSTILE_VERIFY_URL/);
  });

  it('requires SMTP vars in production', () => {
    const prod = { NODE_ENV: 'production', CLIENT_IP_HEADER: 'x-real-ip', ...valid };
    expect(() => loadConfig(prod)).toThrow(/SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS/);
    expect(() => loadConfig({ ...prod, ...prodSmtp, SMTP_PASS: ' ' })).toThrow(/SMTP_PASS/);
    expect(() => loadConfig({ ...prod, ...prodSmtp, SMTP_HOST: 'localhost' })).toThrow(
      /SMTP_HOST.*local/
    );
    expect(() => loadConfig({ ...prod, ...prodSmtp, SMTP_HOST: '127.0.0.1' })).toThrow(
      /SMTP_HOST.*local/
    );
  });

  it('keeps the Mailpit SMTP defaults outside production', () => {
    expect(loadConfig({ ...valid }).smtp).toMatchObject({ host: 'localhost', port: 54325 });
  });

  it('enables rate limiting by default', () => {
    expect(loadConfig({ ...valid }).rateLimitEnabled).toBe(true);
    expect(loadConfig({ ...valid, RATE_LIMIT_ENABLED: 'false' }).rateLimitEnabled).toBe(false);
  });

  it('reads DB_POOL_MAX with a default of 10', () => {
    expect(loadConfig({ ...valid }).dbPoolMax).toBe(10);
    expect(loadConfig({ ...valid, DB_POOL_MAX: '4' }).dbPoolMax).toBe(4);
    expect(() => loadConfig({ ...valid, DB_POOL_MAX: '0' })).toThrow(/DB_POOL_MAX/);
  });

  it('accepts a valid production config', () => {
    const c = loadConfig({
      NODE_ENV: 'production',
      CLIENT_IP_HEADER: 'X-Real-IP',
      ...valid,
      ...prodSmtp,
    });
    expect(c.clientIpHeader).toBe('x-real-ip');
    expect(c.enablePasswordLogin).toBe(false);
  });
});

describe('error handler', () => {
  it('maps AppError and hides unknown errors', async () => {
    app = await testApp();
    app.get('/app-error', async () => {
      throw new AppError(409, 'X', 'y');
    });
    app.get('/boom', async () => {
      throw new Error('secret detail');
    });
    const a = await app.inject({ method: 'GET', url: '/app-error' });
    expect(a.statusCode).toBe(409);
    expect(a.json()).toEqual({ error: { code: 'X', message: 'y' } });

    const b = await app.inject({ method: 'GET', url: '/boom' });
    expect(b.statusCode).toBe(500);
    expect(b.json().error.code).toBe('INTERNAL');
    expect(b.body).not.toContain('secret detail');
    expect(b.body).not.toContain('at ');
  });
});

describe('error handler: validation and client errors', () => {
  it('maps ZodError to 400 VALIDATION', async () => {
    app = await testApp();
    app.get('/zod', async () => {
      z.object({ a: z.string() }).parse({});
    });
    const res = await app.inject({ method: 'GET', url: '/zod' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION');
  });

  it('maps Fastify schema validation to 400 VALIDATION', async () => {
    app = await testApp();
    app.get(
      '/schema',
      {
        schema: {
          querystring: { type: 'object', required: ['q'], properties: { q: { type: 'string' } } },
        },
      },
      async () => ({})
    );
    const res = await app.inject({ method: 'GET', url: '/schema' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION');
  });

  it('maps malformed JSON to 400 BAD_REQUEST', async () => {
    app = await testApp();
    app.post('/json', async () => ({}));
    const res = await app.inject({
      method: 'POST',
      url: '/json',
      headers: { 'content-type': 'application/json' },
      payload: '{not json',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: { code: 'BAD_REQUEST', message: expect.any(String) } });
  });

  it('maps unsupported media type to 415', async () => {
    app = await testApp();
    app.post('/json', async () => ({}));
    const res = await app.inject({
      method: 'POST',
      url: '/json',
      headers: { 'content-type': 'text/weird' },
      payload: 'x',
    });
    expect(res.statusCode).toBe(415);
    expect(res.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});

describe('CORS', () => {
  const preflight = (origin: string) =>
    app!.inject({
      method: 'OPTIONS',
      url: '/health',
      headers: { origin, 'access-control-request-method': 'GET' },
    });

  it.each(['http://localhost:8081', 'http://127.0.0.1:8081'])('allows %s', async (origin) => {
    app = await testApp();
    const res = await preflight(origin);
    expect(res.headers['access-control-allow-origin']).toBe(origin);
    expect(res.headers['access-control-expose-headers']).toContain('set-auth-token');
    expect(res.headers['access-control-expose-headers']).toContain('x-total-count');
    expect(res.headers['access-control-max-age']).toBe('600');
    const allow = String(res.headers['access-control-allow-headers']);
    for (const h of ['authorization', 'content-type', 'x-captcha-response', 'x-otp-intent']) {
      expect(allow).toContain(h);
    }
  });

  it('rejects an unknown origin', async () => {
    app = await testApp();
    const res = await preflight('https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('applies the wildcard rule', async () => {
    app = await testApp({ trustedOrigins: ['https://*.example.pages.dev'] });
    expect(
      (await preflight('https://pr-1.example.pages.dev')).headers['access-control-allow-origin']
    ).toBe('https://pr-1.example.pages.dev');
    for (const bad of ['https://a.b.example.pages.dev', 'https://example.pages.dev.evil.example']) {
      expect((await preflight(bad)).headers['access-control-allow-origin']).toBeUndefined();
    }
  });
});

describe('matchTrustedOrigin', () => {
  it('matches exact entries', () => {
    expect(matchTrustedOrigin('http://localhost:8081', ['http://localhost:8081'])).toBe(true);
    expect(matchTrustedOrigin('http://localhost:8082', ['http://localhost:8081'])).toBe(false);
  });

  it('matches wildcard as exactly one label', () => {
    const t = ['https://*.example.pages.dev'];
    expect(matchTrustedOrigin('https://pr-1.example.pages.dev', t)).toBe(true);
    expect(matchTrustedOrigin('https://a.b.example.pages.dev', t)).toBe(false);
    expect(matchTrustedOrigin('https://example.pages.dev', t)).toBe(false);
    expect(matchTrustedOrigin('https://example.pages.dev.evil.example', t)).toBe(false);
    expect(matchTrustedOrigin('http://pr-1.example.pages.dev', t)).toBe(false);
  });

  it('ignores non-http entries', () => {
    expect(matchTrustedOrigin('eql://', ['eql://'])).toBe(false);
    expect(matchTrustedOrigin('eql://callback', ['eql://'])).toBe(false);
  });
});
