import pg from 'pg';
import { inject } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp, type AppDeps } from '../src/app.js';
import { createAuth } from '../src/auth/auth.js';
import { loadConfig, type Config } from '../src/config.js';
import { createDb } from '../src/db/client.js';
import type { Mailer } from '../src/mail/types.js';

import { TEST_DATABASE_URL } from './env.js';

export { TEST_DATABASE_URL };

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    ...loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-00',
      BETTER_AUTH_URL: 'http://localhost:3000',
      TRUSTED_ORIGINS: 'http://localhost:8081,http://127.0.0.1:8081,eql://',
      TURNSTILE_SECRET: '1x0000000000000000000000000000000AA',
      GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
      ENABLE_PASSWORD_LOGIN: 'true',
      TURNSTILE_VERIFY_URL: inject('turnstileVerifyUrl'),
    }),
    ...overrides,
  };
}

export type SentMail = { to: string; subject: string; html: string; text: string };

/** Mailer that keeps every message in memory instead of sending it. */
export function createMemoryMailer(): Mailer & { sent: SentMail[] } {
  const sent: SentMail[] = [];
  return {
    sent,
    async send(to, subject, html, text) {
      sent.push({ to, subject, html, text });
    },
  };
}

/** Test apps never send real mail: the default mailer is in-memory. */
export async function testApp(
  overrides: Partial<Config> = {},
  deps: AppDeps = {}
): Promise<FastifyInstance> {
  return buildApp(testConfig(overrides), { mailer: createMemoryMailer(), ...deps });
}

/**
 * Creates a verified user (with profile, via the auth database hooks) and a session.
 * `token` is the raw session token; the bearer plugin accepts it in `Authorization: Bearer`.
 */
export async function createTestUser(email: string): Promise<{ id: string; token: string }> {
  const { db, pool } = createDb(TEST_DATABASE_URL);
  try {
    const auth = createAuth({ config: testConfig(), db, mailer: createMemoryMailer() });
    const ctx = await auth.$context;
    const user = await ctx.internalAdapter.createUser(
      {
        email: email.toLowerCase(),
        name: '',
        emailVerified: true,
      },
      { method: 'email-otp' }
    );
    const session = await ctx.internalAdapter.createSession(user.id);
    return { id: user.id, token: session.token };
  } finally {
    await pool.end();
  }
}

/** Empties every user-owned and auth table; keeps content tables. */
export async function resetDb(url: string = TEST_DATABASE_URL): Promise<void> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(
      'TRUNCATE users, auth_user, auth_session, auth_account, auth_verification, auth_rate_limit CASCADE'
    );
  } finally {
    await client.end();
  }
}
