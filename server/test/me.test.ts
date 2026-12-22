import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { userStreaks } from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
const { db, pool } = createDb(TEST_DATABASE_URL);
const me = (id?: string) =>
  app.inject({
    method: 'GET',
    url: '/v1/me',
    headers: id ? { authorization: `Bearer ${id}` } : {},
  });

beforeAll(async () => {
  await resetDb();
  app = await testApp();
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

describe('GET /v1/me', () => {
  it('returns the profile of the caller, without personal data', async () => {
    const u = await createTestUser();
    const res = await me(u.id);
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(u.id);
    expect(Object.keys(res.json()).sort()).toEqual([
      'created_at',
      'id',
      'last_notification_at',
      'notification_time',
      'notification_types',
      'notifications_enabled',
      'onboarding_completed',
      'qa_mode',
      'timezone',
    ]);
  });

  it('creates a missing profile and streak for a user that the identity knows', async () => {
    const id = randomUUID();
    expect((await me(id)).json().id).toBe(id);
    expect(await db.select().from(userStreaks).where(eq(userStreaks.userId, id))).toHaveLength(1);
  });

  it('requires a user', async () => {
    expect((await me()).statusCode).toBe(401);
  });
});
