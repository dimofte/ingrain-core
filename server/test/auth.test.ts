import { randomInt } from 'node:crypto';
import { Writable } from 'node:stream';
import pg from 'pg';
import Fastify, { type FastifyInstance, type LightMyRequestResponse } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LOG_REDACT } from '../src/app.js';
import { UNUSED_AUTH_PATHS } from '../src/auth/auth.js';
import { isAllowedRedirect } from '../src/auth/redirect.js';
import { registerV1 } from '../src/http/v1.js';
import { REJECTED_CAPTCHA } from './env.js';
import type { Config } from '../src/config.js';
import { E2E_USER_ID, seedE2eUser } from '../db/seed.js';
import { createDb } from '../src/db/client.js';
import {
  TEST_DATABASE_URL,
  createMemoryMailer,
  createTestUser,
  resetDb,
  testApp,
  type SentMail,
} from './helpers.js';

const LOCAL_ORIGINS = ['http://localhost:8081', 'http://127.0.0.1:8081', 'eql://'];
const STAGING_ORIGINS = ['https://example.pages.dev', 'https://*.example.pages.dev', 'eql://'];
const PROFILE_FIELDS = [
  'id',
  'email',
  'display_name',
  'timezone',
  'onboarding_completed',
  'notifications_enabled',
  'notification_time',
  'notification_types',
  'last_notification_at',
  'created_at',
  'last_login_at',
  'auth_provider',
  'can_report',
  'qa_mode',
].sort();

let client: pg.Client;
let app: FastifyInstance | undefined;
let mailer: ReturnType<typeof createMemoryMailer>;

beforeAll(async () => {
  client = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await client.connect();
});
afterAll(async () => {
  await client.end();
});
beforeEach(async () => {
  await resetDb();
  mailer = createMemoryMailer();
});
afterEach(async () => {
  await app?.close();
  app = undefined;
});

async function start(overrides: Partial<Config> = {}): Promise<FastifyInstance> {
  app = await testApp(overrides, { mailer });
  return app;
}

const json = { 'content-type': 'application/json' };
const captcha = { 'x-captcha-response': 'dev-bypass' };

function sendOtp(
  a: FastifyInstance,
  email: string,
  intent: 'login' | 'register',
  headers: Record<string, string> = captcha
) {
  return a.inject({
    method: 'POST',
    url: '/api/auth/email-otp/send-verification-otp',
    headers: { ...json, 'x-otp-intent': intent, ...headers },
    payload: { email, type: 'sign-in' },
  });
}

function signInOtp(a: FastifyInstance, email: string, otp: string, name?: string) {
  return a.inject({
    method: 'POST',
    url: '/api/auth/sign-in/email-otp',
    headers: json,
    payload: { email, otp, ...(name === undefined ? {} : { name }) },
  });
}

function codeOf(mail: SentMail | undefined): string {
  const m = /\b(\d{6})\b/.exec(mail?.text ?? '');
  if (!m) throw new Error('no 6-digit code in mail');
  return m[1]!;
}

/** Registers `email` through the real OTP flow; returns the sign-in response. */
async function register(a: FastifyInstance, email: string, name?: string) {
  const sent = await sendOtp(a, email, 'register');
  expect(sent.statusCode).toBe(200);
  return signInOtp(a, email, codeOf(mailer.sent.at(-1)), name);
}

function sessionCookie(res: LightMyRequestResponse): string {
  const raw = res.headers['set-cookie'];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const found = list.find((c) => c.includes('session_token='));
  if (!found) throw new Error('no session cookie');
  return found.split(';')[0]!;
}

async function profileRow(id: string) {
  const r = await client.query('SELECT * FROM users WHERE id = $1', [id]);
  return r.rows[0];
}

describe('email OTP', () => {
  it('rejects login intent for an unknown email without sending mail', async () => {
    const a = await start();
    const res = await sendOtp(a, 'nobody@eql.com', 'login');
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe('NO_ACCOUNT');
    expect(mailer.sent).toHaveLength(0);
  });

  it('registers a new user and creates the profile', async () => {
    const a = await start();
    const sent = await sendOtp(a, 'new@eql.com', 'register');
    expect(sent.statusCode).toBe(200);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]!.to).toBe('new@eql.com');

    const res = await signInOtp(a, 'new@eql.com', codeOf(mailer.sent[0]), '  Ana  ');
    expect(res.statusCode).toBe(200);
    expect(res.headers['set-auth-token']).toBeTruthy();

    const id = res.json().user.id as string;
    const row = await profileRow(id);
    expect(row.display_name).toBe('Ana');
    expect(row.email).toBe('new@eql.com');
    expect(row.auth_provider).toBe('email');
    expect(row.last_login_at).toBeInstanceOf(Date);
    const streak = await client.query('SELECT 1 FROM user_streaks WHERE user_id = $1', [id]);
    expect(streak.rowCount).toBe(1);
  });

  it('caps display_name at 80 chars and stores blank names as NULL', async () => {
    const a = await start();
    const long = await register(a, 'long@eql.com', 'x'.repeat(100));
    expect((await profileRow(long.json().user.id)).display_name).toHaveLength(80);
    const blank = await register(a, 'blank@eql.com', '   ');
    expect((await profileRow(blank.json().user.id)).display_name).toBeNull();
  });

  it('treats email case-insensitively', async () => {
    const a = await start();
    const first = await register(a, 'test2@eql.com');
    const id = first.json().user.id;

    expect((await sendOtp(a, 'Test2@EQL.com', 'login')).statusCode).toBe(200);
    const again = await signInOtp(a, 'Test2@EQL.com', codeOf(mailer.sent.at(-1)));
    expect(again.statusCode).toBe(200);
    expect(again.json().user.id).toBe(id);

    await register(a, 'TEST2@eql.com');
    const count = await client.query(
      "SELECT count(*)::int AS n FROM auth_user WHERE lower(email) = 'test2@eql.com'"
    );
    expect(count.rows[0].n).toBe(1);
  });

  it('requires the captcha header on send', async () => {
    const a = await start();
    const res = await sendOtp(a, 'new@eql.com', 'register', {});
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('MISSING_RESPONSE');
    expect(mailer.sent).toHaveLength(0);
  });

  it('rejects a captcha token the verifier refuses (local stub, no network)', async () => {
    const a = await start();
    const res = await sendOtp(a, 'new@eql.com', 'register', {
      'x-captcha-response': REJECTED_CAPTCHA,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().code).toBe('VERIFICATION_FAILED');
    expect(mailer.sent).toHaveLength(0);
  });

  it('limits OTP sign-in attempts to 10 per 60 s per IP', async () => {
    const a = await start();
    for (let i = 0; i < 10; i++) {
      expect((await signInOtp(a, `guess${i}@eql.com`, '123456')).statusCode).toBe(400);
    }
    expect((await signInOtp(a, 'guess10@eql.com', '123456')).statusCode).toBe(429);
  });

  it('locks the code after 3 wrong attempts', async () => {
    const a = await start();
    await sendOtp(a, 'new@eql.com', 'register');
    const code = codeOf(mailer.sent[0]);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i++) {
      expect((await signInOtp(a, 'new@eql.com', wrong)).statusCode).toBe(400);
    }
    const last = await signInOtp(a, 'new@eql.com', code);
    expect(last.statusCode).toBe(403);
    expect(last.json().code).toBe('TOO_MANY_ATTEMPTS');
  });

  it('limits sends to 3 per 60 s per IP', async () => {
    const a = await start();
    for (let i = 0; i < 3; i++) {
      expect((await sendOtp(a, `rl${i}@eql.com`, 'register')).statusCode).toBe(200);
    }
    expect((await sendOtp(a, 'rl3@eql.com', 'register')).statusCode).toBe(429);
  });

  it('ignores a spoofed X-Forwarded-For when a client IP header is configured', async () => {
    const a = await start({ clientIpHeader: 'x-real-ip' });
    const spoof = () =>
      `${randomInt(1, 255)}.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 255)}`;
    for (let i = 0; i < 3; i++) {
      const res = await sendOtp(a, `xff${i}@eql.com`, 'register', {
        ...captcha,
        'x-real-ip': '1.1.1.1',
        'x-forwarded-for': spoof(),
      });
      expect(res.statusCode).toBe(200);
    }
    const res = await sendOtp(a, 'xff3@eql.com', 'register', {
      ...captcha,
      'x-real-ip': '1.1.1.1',
      'x-forwarded-for': spoof(),
    });
    expect(res.statusCode).toBe(429);
  });
});

describe('auth route surface', () => {
  /** Better Auth routes served over HTTP: what the app and the OAuth flow call. */
  const EXPOSED = [
    '/callback/:id',
    '/email-otp/send-verification-otp',
    '/error',
    '/get-session',
    '/ok',
    '/one-time-token/verify',
    '/sign-in/email-otp',
    '/sign-out',
  ];
  /** Has a path parameter, so `authRoutes` blocks it instead of `disabledPaths`. */
  const BLOCKED_BY_ROUTE = ['/reset-password/:token'];

  function endpoints(a: FastifyInstance): { path: string; method: string }[] {
    return Object.values(a.auth.api as Record<string, unknown>).flatMap((ep) => {
      const { path, options } = ep as { path?: string; options?: { method?: unknown } };
      if (!path) return []; // server-only (no HTTP route)
      const methods = options?.method;
      const method = Array.isArray(methods) ? String(methods[0]) : String(methods ?? 'GET');
      return [{ path, method }];
    });
  }

  function exposed(a: FastifyInstance): string[] {
    const disabled = new Set(a.auth.options.disabledPaths ?? []);
    return endpoints(a)
      .map((e) => e.path)
      .filter((p) => !disabled.has(p) && !BLOCKED_BY_ROUTE.includes(p))
      .sort();
  }

  it('exposes exactly the routes the app uses (production config)', async () => {
    const a = await start({ enablePasswordLogin: false });
    expect(exposed(a)).toEqual(EXPOSED);
  });

  it('adds only email + password sign-in when password login is enabled', async () => {
    const a = await start({ enablePasswordLogin: true });
    expect(exposed(a)).toEqual([...EXPOSED, '/sign-in/email'].sort());
  });

  it('answers 404 on every disabled route and sends no mail', async () => {
    const a = await start({ enablePasswordLogin: false });
    const methods = new Map(endpoints(a).map((e) => [e.path, e.method]));
    for (const path of [...UNUSED_AUTH_PATHS, '/sign-in/email']) {
      expect(methods.has(path), `${path} is not a Better Auth route`).toBe(true);
      const method = methods.get(path) === 'GET' ? 'GET' : 'POST';
      const res = await a.inject({
        method,
        url: `/api/auth${path}`,
        headers: { ...json, ...captcha },
        ...(method === 'POST' ? { payload: { email: 'probe@example.com', otp: '123456' } } : {}),
      });
      expect(res.statusCode, `${method} ${path}`).toBe(404);
    }
    const reset = await a.inject({ method: 'GET', url: '/api/auth/reset-password/some-token' });
    expect(reset.statusCode).toBe(404);
    expect(mailer.sent).toHaveLength(0);
  });

  it.each(['forget-password', 'email-verification', 'change-email'])(
    'refuses to send a %s OTP',
    async (type) => {
      const a = await start();
      await createTestUser('otp-type@example.com');
      const res = await a.inject({
        method: 'POST',
        url: '/api/auth/email-otp/send-verification-otp',
        headers: { ...json, ...captcha, 'x-otp-intent': 'login' },
        payload: { email: 'otp-type@example.com', type },
      });
      expect(res.statusCode).toBe(400);
      expect(mailer.sent).toHaveLength(0);
    }
  );
});

describe('email + password sign-in', () => {
  const signIn = (a: FastifyInstance) =>
    a.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { ...json, ...captcha },
      payload: { email: 'test@eql.com', password: 'test' },
    });

  it('is not found when disabled', async () => {
    const a = await start({ enablePasswordLogin: false });
    expect((await signIn(a)).statusCode).toBe(404);
  });

  it('signs in the seeded E2E user when enabled', async () => {
    const { db, pool } = createDb(TEST_DATABASE_URL);
    try {
      // Only the user part of the E2E seed; the quest fixture needs content.
      await seedE2eUser(db);
    } finally {
      await pool.end();
    }
    const a = await start({ enablePasswordLogin: true });
    const res = await signIn(a);
    expect(res.statusCode).toBe(200);
    expect(res.json().user.id).toBe(E2E_USER_ID);
    expect(res.headers['set-auth-token']).toBeTruthy();
  });
});

describe('GET /v1/me', () => {
  it('returns exactly the profile fields for a bearer session', async () => {
    const a = await start();
    const user = await createTestUser('me@eql.com');
    const res = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: `Bearer ${user.token}` },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Object.keys(body).sort()).toEqual(PROFILE_FIELDS);
    expect(body.id).toBe(user.id);
    expect(body.email).toBe('me@eql.com');
    expect(body.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });

  it('accepts the set-auth-token from OTP sign-in', async () => {
    const a = await start();
    const res = await register(a, 'tok@eql.com');
    const me = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: `Bearer ${res.headers['set-auth-token']}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().id).toBe(res.json().user.id);
  });

  it('rejects missing auth and cookie-only sessions', async () => {
    const a = await start();
    expect((await a.inject({ method: 'GET', url: '/v1/me' })).statusCode).toBe(401);
    const res = await register(a, 'cookie@eql.com');
    const me = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { cookie: sessionCookie(res) },
    });
    expect(me.statusCode).toBe(401);
    expect(me.json().error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an unknown bearer token', async () => {
    const a = await start();
    const res = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: 'Bearer not-a-session' },
    });
    expect(res.statusCode).toBe(401);
  });

  it('recreates a missing profile row', async () => {
    const a = await start();
    const user = await createTestUser('gone@eql.com');
    await client.query('DELETE FROM users WHERE id = $1', [user.id]);
    const res = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: `Bearer ${user.token}` },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(user.id);
    expect(await profileRow(user.id)).toBeTruthy();
    const streak = await client.query('SELECT 1 FROM user_streaks WHERE user_id = $1', [user.id]);
    expect(streak.rowCount).toBe(1);
  });
});

describe('registerV1', () => {
  it('requires a bearer session for every route in the scope, before validation', async () => {
    const a = await start();
    await registerV1(a, [
      async (scope) => {
        scope.get(
          '/v1/probe',
          {
            schema: {
              querystring: {
                type: 'object',
                required: ['q'],
                properties: { q: { type: 'string' } },
              },
            },
          },
          async (request) => ({ id: request.user.id })
        );
      },
    ]);
    expect((await a.inject({ method: 'GET', url: '/v1/probe' })).statusCode).toBe(401);
    expect((await a.inject({ method: 'GET', url: '/v1/probe?q=1' })).statusCode).toBe(401);
    const user = await createTestUser('probe@eql.com');
    const ok = await a.inject({
      method: 'GET',
      url: '/v1/probe?q=1',
      headers: { authorization: `Bearer ${user.token}` },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toEqual({ id: user.id });
  });
});

describe('GET /v1/auth/providers', () => {
  it('lists Google when its client ID and secret are set, without a session', async () => {
    const a = await start();
    const res = await a.inject({ method: 'GET', url: '/v1/auth/providers' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ providers: ['google'] });
    expect(res.headers['cache-control']).toBe('public, max-age=300');
  });

  it.each([
    ['no Google client', { googleClientId: '', googleClientSecret: '' }],
    ['only a client ID', { googleClientSecret: '' }],
    ['only a secret', { googleClientId: '' }],
  ])('lists nothing with %s, and the OAuth start refuses Google', async (_label, overrides) => {
    const a = await start(overrides);
    const res = await a.inject({ method: 'GET', url: '/v1/auth/providers' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ providers: [] });
    const startRes = await a.inject({
      method: 'GET',
      url: `/v1/auth/oauth/start?provider=google&redirect=${encodeURIComponent('http://127.0.0.1:8081/auth/callback')}`,
    });
    expect(startRes.statusCode).toBe(400);
  });
});

describe('OAuth start', () => {
  const appCallback = 'http://127.0.0.1:8081/auth/callback?provider=google';

  it('redirects to Google and sets the state cookie', async () => {
    const a = await start();
    const res = await a.inject({
      method: 'GET',
      url: `/v1/auth/oauth/start?provider=google&redirect=${encodeURIComponent(appCallback)}`,
    });
    expect(res.statusCode).toBe(302);
    const location = new URL(String(res.headers.location));
    expect(location.host).toBe('accounts.google.com');
    expect(location.searchParams.get('redirect_uri')).toBe(
      'http://localhost:3000/api/auth/callback/google'
    );
    expect(String(res.headers['set-cookie'])).toMatch(/better-auth\.state=/);
  });

  it('rejects an untrusted redirect without setting a cookie', async () => {
    const a = await start();
    const res = await a.inject({
      method: 'GET',
      url: `/v1/auth/oauth/start?provider=google&redirect=${encodeURIComponent('https://evil.example/cb')}`,
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('INVALID_REDIRECT');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects an unknown provider', async () => {
    const a = await start();
    const res = await a.inject({
      method: 'GET',
      url: `/v1/auth/oauth/start?provider=github&redirect=${encodeURIComponent(appCallback)}`,
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION');
  });
});

describe('OAuth handoff', () => {
  const complete = (a: FastifyInstance, redirect: string, cookie?: string) =>
    a.inject({
      method: 'GET',
      url: `/v1/auth/oauth/complete?redirect=${encodeURIComponent(redirect)}`,
      headers: cookie ? { cookie } : {},
    });

  it('exchanges a session cookie for a one-time token, usable once', async () => {
    const a = await start();
    const cookie = sessionCookie(await register(a, 'oauth@eql.com'));
    const res = await complete(a, 'http://localhost:8081/auth/callback', cookie);
    expect(res.statusCode).toBe(302);
    const location = String(res.headers.location);
    expect(location.startsWith('http://localhost:8081/auth/callback')).toBe(true);
    const ott = new URL(location).searchParams.get('ott');
    expect(ott).toBeTruthy();

    const verify = await a.inject({
      method: 'POST',
      url: '/api/auth/one-time-token/verify',
      headers: json,
      payload: { token: ott },
    });
    expect(verify.statusCode).toBe(200);
    const bearer = verify.headers['set-auth-token'];
    expect(bearer).toBeTruthy();
    const me = await a.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: `Bearer ${bearer}` },
    });
    expect(me.statusCode).toBe(200);

    const reuse = await a.inject({
      method: 'POST',
      url: '/api/auth/one-time-token/verify',
      headers: json,
      payload: { token: ott },
    });
    expect(reuse.statusCode).toBe(400);
  });

  it('rejects an untrusted redirect', async () => {
    const a = await start();
    const res = await complete(a, 'https://evil.example/cb');
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('INVALID_REDIRECT');
  });

  it('accepts a PR preview origin with the staging list', async () => {
    const a = await start({ trustedOrigins: STAGING_ORIGINS });
    const user = await register(a, 'pr@eql.com');
    const res = await complete(a, 'https://pr-7.example.pages.dev/auth/callback', sessionCookie(user));
    expect(res.statusCode).toBe(302);
    expect(String(res.headers.location)).toMatch(
      /^https:\/\/pr-7\.example\.pages\.dev\/auth\/callback\?ott=/
    );
  });

  it('accepts the native scheme', async () => {
    const a = await start();
    const user = await register(a, 'native@eql.com');
    const res = await complete(a, 'eql://auth/callback', sessionCookie(user));
    expect(res.statusCode).toBe(302);
    expect(String(res.headers.location)).toMatch(/^eql:\/\/auth\/callback\?ott=/);
  });

  it.each([
    ['an invalid', async () => 'better-auth.session_token=not-a-real-token.sig'],
    [
      'an expired',
      async () => {
        const cookie = sessionCookie(await register(app!, 'expired@eql.com'));
        await client.query("UPDATE auth_session SET expires_at = now() - interval '1 minute'");
        return cookie;
      },
    ],
  ])('redirects with error=no_session for %s session cookie', async (_label, makeCookie) => {
    const a = await start();
    const res = await complete(a, 'http://localhost:8081/auth/callback', await makeCookie());
    expect(res.statusCode).toBe(302);
    const location = new URL(String(res.headers.location));
    expect(location.searchParams.get('error')).toBe('no_session');
    expect(location.searchParams.get('ott')).toBeNull();
  });

  it('redirects with error=no_session without a session', async () => {
    const a = await start();
    const res = await complete(a, 'http://localhost:8081/auth/callback');
    expect(res.statusCode).toBe(302);
    const location = new URL(String(res.headers.location));
    expect(location.origin + location.pathname).toBe('http://localhost:8081/auth/callback');
    expect(location.searchParams.get('error')).toBe('no_session');
    expect(location.searchParams.get('ott')).toBeNull();
  });
});

describe('logging', () => {
  const capture = () => {
    const lines: string[] = [];
    const stream = new Writable({
      write(chunk, _enc, cb) {
        lines.push(String(chunk));
        cb();
      },
    });
    return { stream, text: () => lines.join('') };
  };

  it('redacts credential headers wherever they are logged', async () => {
    const out = capture();
    // Identity serializers: log full req/res objects (Fastify's defaults drop headers).
    const logger = Fastify({
      logger: {
        stream: out.stream,
        redact: LOG_REDACT,
        serializers: { req: (r: object) => ({ ...r }), res: (r: object) => ({ ...r }) },
      },
    });
    logger.log.info(
      {
        req: { headers: { authorization: 'Bearer abc', cookie: 'better-auth.session_token=xyz' } },
        res: { headers: { 'set-auth-token': 'tok123', 'set-cookie': ['s=cookie456'] } },
      },
      'headers'
    );
    await logger.close();
    const entry = JSON.parse(out.text());
    expect(entry.req.headers).toEqual({ authorization: '[Redacted]', cookie: '[Redacted]' });
    expect(entry.res.headers).toEqual({
      'set-auth-token': '[Redacted]',
      'set-cookie': '[Redacted]',
    });
    for (const secret of ['abc', 'xyz', 'tok123', 'cookie456']) {
      expect(out.text()).not.toContain(secret);
    }
  });

  it('never logs the bearer token in app request logs', async () => {
    const out = capture();
    app = await testApp({}, { mailer, logStream: out.stream });
    // A route that logs its raw request headers: redaction must still hide the token.
    app.get('/log-headers', async (request) => {
      request.log.info({ headers: request.headers }, 'request headers');
      return {};
    });
    await app.inject({ method: 'GET', url: '/v1/me', headers: { authorization: 'Bearer abc' } });
    await app.inject({
      method: 'GET',
      url: '/log-headers',
      headers: { authorization: 'Bearer abc' },
    });
    expect(out.text()).toContain('/v1/me');
    expect(out.text()).toContain('"authorization":"[Redacted]"');
    expect(out.text()).not.toContain('abc');
  });
});

describe('isAllowedRedirect', () => {
  it.each([
    ['http://localhost:8081/x', LOCAL_ORIGINS, true],
    ['http://127.0.0.1:8081/x', LOCAL_ORIGINS, true],
    ['https://pr-7.example.pages.dev/x', STAGING_ORIGINS, true],
    ['eql://auth/callback', LOCAL_ORIGINS, true],
    ['https://evil.example/x', LOCAL_ORIGINS, false],
    ['javascript:alert(1)', LOCAL_ORIGINS, false],
    ['//evil.example', LOCAL_ORIGINS, false],
    ['http://localhost:8081@evil.example/x', LOCAL_ORIGINS, false],
  ])('%s → %s', (url, origins, expected) => {
    expect(isAllowedRedirect(url, origins)).toBe(expected);
  });
});

describe('account provider hook', () => {
  it('sets auth_provider from the first account when it is still NULL', async () => {
    const a = await start();
    const ctx = await a.auth.$context;
    const user = await ctx.internalAdapter.createUser(
      {
        email: 'g@eql.com',
        name: 'G',
        emailVerified: true,
      },
      { method: 'email-otp' }
    );
    expect((await profileRow(user.id)).auth_provider).toBeNull();
    await ctx.internalAdapter.createAccount({
      userId: user.id,
      providerId: 'google',
      accountId: 'google-123',
    });
    expect((await profileRow(user.id)).auth_provider).toBe('google');
  });

  it('marks a new Google user as google, not email', async () => {
    const a = await start();
    const ctx = await a.auth.$context;
    // Same internal path as the OAuth callback for a new user: user + account, then session.
    const { user } = await ctx.internalAdapter.createOAuthUser(
      { email: 'new.google@eql.com', name: 'New Google', emailVerified: true },
      { providerId: 'google', accountId: 'google-789' }
    );
    await ctx.internalAdapter.createSession(user.id);
    const row = await profileRow(user.id);
    expect(row.auth_provider).toBe('google');
    expect(row.display_name).toBe('New Google');
    expect(row.last_login_at).toBeInstanceOf(Date);
  });

  it('keeps an existing provider', async () => {
    const a = await start();
    const user = await createTestUser('e@eql.com');
    expect((await profileRow(user.id)).auth_provider).toBe('email');
    const ctx = await a.auth.$context;
    await ctx.internalAdapter.createAccount({
      userId: user.id,
      providerId: 'google',
      accountId: 'google-456',
    });
    expect((await profileRow(user.id)).auth_provider).toBe('email');
  });
});
