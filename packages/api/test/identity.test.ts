import type { FastifyInstance } from 'fastify';
import { Writable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApi } from '../src/app.js';
import { LOCAL_PROFILE_ID, localProfile } from '../src/identity.js';
import { resetDb, testApp, testConfig, testIdentity } from './helpers.js';

let app: FastifyInstance | undefined;
beforeEach(() => resetDb());
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('local profile', () => {
  it('is the default, needs no token and can write progress at once', async () => {
    app = await createApi(testConfig());
    const me = await app.inject({ method: 'GET', url: '/v1/me' });
    expect(me.statusCode).toBe(200);
    expect(me.json().id).toBe(LOCAL_PROFILE_ID);
    const streak = await app.inject({ method: 'GET', url: '/v1/me/streak' });
    expect(streak.statusCode).toBe(200);
  });

  it('ignores a token, so a caller cannot choose another user', async () => {
    app = await createApi(testConfig());
    const res = await app.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: 'Bearer 11111111-1111-4111-8111-111111111111' },
    });
    expect(res.json().id).toBe(LOCAL_PROFILE_ID);
  });

  it('refuses to start in production', async () => {
    const config = testConfig({ nodeEnv: 'production' });
    await expect(createApi(config)).rejects.toThrow(/local profile.*production/i);
    await expect(createApi(config, { identity: localProfile() })).rejects.toThrow(/production/);
  });
});

describe('host app connection points', () => {
  it('starts in production with its own identity', async () => {
    app = await testApp({ nodeEnv: 'production' });
    expect((await app.inject({ method: 'GET', url: '/live' })).statusCode).toBe(200);
  });

  it('puts plugins behind requireUser and identity routes in front of it', async () => {
    app = await testApp(
      {},
      {
        identity: {
          ...testIdentity,
          register: async (instance) => {
            instance.get('/v1/auth/ping', async () => ({ open: true }));
          },
          cors: { allowedHeaders: ['x-host-header'], exposedHeaders: ['x-host-token'] },
        },
        plugins: [
          async (instance) => {
            instance.get('/v1/host', async (request) => ({ user: request.user.id }));
          },
        ],
      }
    );
    expect((await app.inject({ method: 'GET', url: '/v1/auth/ping' })).json()).toEqual({
      open: true,
    });
    expect((await app.inject({ method: 'GET', url: '/v1/host' })).statusCode).toBe(401);
    const id = '11111111-1111-4111-8111-111111111111';
    const host = await app.inject({
      method: 'GET',
      url: '/v1/host',
      headers: { authorization: `Bearer ${id}`, origin: 'http://localhost:8081' },
    });
    expect(host.json()).toEqual({ user: id });
    expect(host.headers['access-control-expose-headers']).toContain('x-host-token');
    const preflight = await app.inject({
      method: 'OPTIONS',
      url: '/v1/host',
      headers: { origin: 'http://localhost:8081', 'access-control-request-method': 'GET' },
    });
    expect(preflight.headers['access-control-allow-headers']).toContain('x-host-header');
  });
});

describe('logs', () => {
  it('contain no IP address, user agent or token', async () => {
    let out = '';
    const logStream = new Writable({
      write(chunk, _enc, done) {
        out += String(chunk);
        done();
      },
    });
    app = await testApp({}, { logStream });
    const res = await app.inject({
      method: 'GET',
      url: '/v1/me',
      remoteAddress: '203.0.113.7',
      headers: { 'user-agent': 'secret-agent', authorization: 'Bearer secret-token' },
    });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
    expect(out).toContain('/v1/me');
    for (const s of ['203.0.113.7', 'secret-agent', 'remoteAddress', 'secret-token']) {
      expect(out).not.toContain(s);
    }
  });
});
