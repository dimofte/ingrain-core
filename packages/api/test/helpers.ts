import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { createApi, type ApiOptions } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';
import { createDb } from '../src/db/client.js';
import { AppError } from '../src/http/errors.js';
import type { Identity } from '../src/identity.js';
import { ensureProfile } from '../src/me/profile.js';
import { EXAMPLE_COURSES, TEST_DATABASE_URL } from './env.js';

export { EXAMPLE_COURSES, TEST_DATABASE_URL };

export function testConfig(overrides: Partial<Config> = {}): Config {
  return { ...loadConfig({ NODE_ENV: 'test', DATABASE_URL: TEST_DATABASE_URL }), ...overrides };
}

/**
 * A multi-user identity, as a host app would pass one: the bearer token is the user id.
 * It lets the route tests check that users stay separate and that calls without a user get 401.
 */
export const testIdentity: Identity = {
  requireUser: async (request) => {
    const id = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    if (!id) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    request.user = { id };
  },
};

export async function testApp(
  overrides: Partial<Config> = {},
  options: ApiOptions = {}
): Promise<FastifyInstance> {
  return createApi(testConfig(overrides), { identity: testIdentity, ...options });
}

/** Creates a user with a profile. `token` goes in `Authorization: Bearer`. */
export async function createTestUser(): Promise<{ id: string; token: string }> {
  const { db, pool } = createDb(TEST_DATABASE_URL);
  try {
    const id = randomUUID();
    await ensureProfile(db, id);
    return { id, token: id };
  } finally {
    await pool.end();
  }
}

/** Empties every user-owned table; keeps content tables. */
export async function resetDb(url: string = TEST_DATABASE_URL): Promise<void> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('TRUNCATE users CASCADE');
  } finally {
    await client.end();
  }
}
