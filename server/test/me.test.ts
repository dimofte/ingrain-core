import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  courses,
  lessons,
  screenFeedback,
  screens,
  sections,
  topics,
  users,
} from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
const { db, pool } = createDb(TEST_DATABASE_URL);

const C = randomUUID();
const L = randomUUID();
const SC = randomUUID();

let seq = 0;
async function newUser() {
  const u = await createTestUser(`me-${++seq}-${Date.now()}@example.com`);
  return { id: u.id, headers: { authorization: `Bearer ${u.token}` } };
}
type User = Awaited<ReturnType<typeof newUser>>;

const body = (extra: Record<string, unknown> = {}) => ({
  screen_id: SC,
  lesson_id: L,
  course_id: C,
  screen_order: 3,
  category: 'wrong_answer',
  comment: 'hello',
  ...extra,
});
const post = (u: User, payload: unknown) =>
  app.inject({
    method: 'POST',
    url: '/v1/feedback',
    headers: u.headers,
    payload: payload as object,
  });
const rows = (userId: string) =>
  db.select().from(screenFeedback).where(eq(screenFeedback.userId, userId));

beforeAll(async () => {
  await resetDb();
  const S = randomUUID();
  const T = randomUUID();
  await db.insert(courses).values({ id: C, name: 'me fixture' });
  await db.insert(sections).values({ id: S, courseId: C, name: 's', sectionOrder: 1 });
  await db.insert(topics).values({ id: T, sectionId: S, name: 't', order: 1 });
  await db.insert(lessons).values({ id: L, topicId: T, name: 'l', order: 1 });
  await db
    .insert(screens)
    .values({ id: SC, lessonId: L, screenOrder: 3, screenType: 'info', content: {} });
  app = await testApp();
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

describe('POST /v1/feedback', () => {
  it('stores the report with user_id from the session, ignoring a body user_id', async () => {
    const a = await newUser();
    const b = await newUser();
    const res = await post(a, body({ user_id: b.id }));
    expect(res.statusCode).toBe(204);
    const [r] = await rows(a.id);
    expect(r).toMatchObject({
      screenId: SC,
      lessonId: L,
      courseId: C,
      screenOrder: 3,
      category: 'wrong_answer',
      comment: 'hello',
    });
    expect(await rows(b.id)).toEqual([]);
  });

  it('stores blank, whitespace-only and missing comments as NULL; trims others', async () => {
    const u = await newUser();
    for (const comment of ['  ', '', null, undefined]) {
      expect((await post(u, body({ comment }))).statusCode).toBe(204);
    }
    await post(u, body({ comment: '  padded  ' }));
    const comments = (await rows(u.id)).map((r) => r.comment).sort();
    expect(comments).toEqual(['padded', null, null, null, null].sort());
  });

  it('requires category', async () => {
    const u = await newUser();
    for (const category of [undefined, '']) {
      const res = await post(u, body({ category }));
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION');
    }
    expect(await rows(u.id)).toEqual([]);
  });

  it('rejects a comment over 2000 chars, accepts exactly 2000', async () => {
    const u = await newUser();
    expect((await post(u, body({ comment: 'x'.repeat(2001) }))).statusCode).toBe(400);
    expect((await post(u, body({ comment: 'x'.repeat(2000) }))).statusCode).toBe(204);
  });

  it('403 REPORTING_DISABLED when can_report is false', async () => {
    const u = await newUser();
    await db.update(users).set({ canReport: false }).where(eq(users.id, u.id));
    const res = await post(u, body());
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('REPORTING_DISABLED');
    expect(await rows(u.id)).toEqual([]);
  });

  it('unknown screen → 400; no token → 401', async () => {
    const u = await newUser();
    expect((await post(u, body({ screen_id: randomUUID() }))).statusCode).toBe(400);
    const res = await app.inject({ method: 'POST', url: '/v1/feedback', payload: body() });
    expect(res.statusCode).toBe(401);
  });
});
