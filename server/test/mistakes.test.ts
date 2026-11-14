import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  courses,
  lessons,
  screens,
  sections,
  topics,
  userExerciseMistakes,
} from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
const { db, pool } = createDb(TEST_DATABASE_URL);

const C = randomUUID();
const S = randomUUID();
const T = randomUUID();
const L1 = randomUUID();
const L2 = randomUUID();
const L3 = randomUUID();
const SC = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]; // 0-2 in L1, 3 in L2
const CONTENT = { question: 'q', options: ['a', 'b'] };

let seq = 0;
async function newUser() {
  const u = await createTestUser(`mistakes-${++seq}-${Date.now()}@example.com`);
  return { id: u.id, headers: { authorization: `Bearer ${u.token}` } };
}
type User = Awaited<ReturnType<typeof newUser>>;

const put = (u: User, screenId: string, lessonId: string, selectedAnswer: unknown = 'a') =>
  app.inject({
    method: 'PUT',
    url: `/v1/me/mistakes/${screenId}`,
    headers: u.headers,
    payload: { lessonId, selectedAnswer },
  });
const patch = (u: User, screenId: string, selectedAnswer: unknown = 'b') =>
  app.inject({
    method: 'PATCH',
    url: `/v1/me/mistakes/${screenId}`,
    headers: u.headers,
    payload: { selectedAnswer },
  });
const mastered = (u: User, screenId: string) =>
  app.inject({ method: 'POST', url: `/v1/me/mistakes/${screenId}/mastered`, headers: u.headers });
const eligible = (u: User, query: string) =>
  app.inject({ method: 'GET', url: `/v1/me/mistakes/eligible?${query}`, headers: u.headers });

async function row(userId: string, screenId: string) {
  const [r] = await db
    .select()
    .from(userExerciseMistakes)
    .where(
      and(eq(userExerciseMistakes.userId, userId), eq(userExerciseMistakes.screenId, screenId))
    );
  return r;
}

const FUTURE = encodeURIComponent(new Date(Date.now() + 3600_000).toISOString());

beforeAll(async () => {
  await resetDb();
  await db.insert(courses).values({ id: C, name: 'mistakes fixture' });
  await db.insert(sections).values({ id: S, courseId: C, name: 's', sectionOrder: 1 });
  await db.insert(topics).values({ id: T, sectionId: S, name: 't', order: 1 });
  await db.insert(lessons).values([
    { id: L1, topicId: T, name: 'l1', order: 1 },
    { id: L2, topicId: T, name: 'l2', order: 2 },
    { id: L3, topicId: T, name: 'l3', order: 3 },
  ]);
  await db.insert(screens).values(
    SC.map((id, i) => ({
      id,
      lessonId: i < 3 ? L1 : L2,
      screenOrder: i + 1,
      screenType: 'multiple_choice_single',
      content: CONTENT,
    }))
  );
  app = await testApp();
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

describe('mistake writes', () => {
  it('PUT new → rep_count 1; PUT again → 2 with newer attempted_at; PATCH → 3', async () => {
    const u = await newUser();
    expect((await put(u, SC[0]!, L1)).statusCode).toBe(204);
    const r1 = (await row(u.id, SC[0]!))!;
    expect(r1.repCount).toBe(1);
    expect(r1.isLastCorrect).toBe(false);
    expect(r1.selectedAnswer).toBe('a');

    expect((await put(u, SC[0]!, L1, 'c')).statusCode).toBe(204);
    const r2 = (await row(u.id, SC[0]!))!;
    expect(r2.repCount).toBe(2);
    expect(r2.attemptedAt.getTime()).toBeGreaterThan(r1.attemptedAt.getTime());
    expect(r2.createdAt.getTime()).toBe(r1.createdAt.getTime());
    expect(r2.selectedAnswer).toBe('c');

    expect((await patch(u, SC[0]!, ['x'])).statusCode).toBe(204);
    const r3 = (await row(u.id, SC[0]!))!;
    expect(r3.repCount).toBe(3);
    expect(r3.attemptedAt.getTime()).toBeGreaterThan(r2.attemptedAt.getTime());
    expect(r3.selectedAnswer).toEqual(['x']);
    expect(r3.isLastCorrect).toBe(false);
  });

  it('mastered changes only is_last_correct; PUT afterwards re-opens it', async () => {
    const u = await newUser();
    await put(u, SC[0]!, L1);
    const before = (await row(u.id, SC[0]!))!;
    expect((await mastered(u, SC[0]!)).statusCode).toBe(204);
    const after = (await row(u.id, SC[0]!))!;
    expect(after.isLastCorrect).toBe(true);
    expect(after.repCount).toBe(before.repCount);
    expect(after.attemptedAt.getTime()).toBe(before.attemptedAt.getTime());
    await put(u, SC[0]!, L1);
    expect((await row(u.id, SC[0]!))!.isLastCorrect).toBe(false);
  });

  it('PUT with a lessonId that does not own the screen → 400 VALIDATION', async () => {
    const u = await newUser();
    const res = await put(u, SC[0]!, L2);
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION');
    expect(await row(u.id, SC[0]!)).toBeUndefined();
    expect((await put(u, randomUUID(), L1)).statusCode).toBe(400);
  });

  it('rejects a missing selectedAnswer and a bad screen id', async () => {
    const u = await newUser();
    const res = await app.inject({
      method: 'PUT',
      url: `/v1/me/mistakes/${SC[0]}`,
      headers: u.headers,
      payload: { lessonId: L1 },
    });
    expect(res.statusCode).toBe(400);
    expect((await patch(u, 'nope')).statusCode).toBe(400);
  });

  it('IDOR: another user PATCH / mastered → 404 MISTAKE_NOT_FOUND, row unchanged', async () => {
    const a = await newUser();
    const b = await newUser();
    await put(a, SC[0]!, L1);
    const before = (await row(a.id, SC[0]!))!;
    for (const res of [await patch(b, SC[0]!), await mastered(b, SC[0]!)]) {
      expect(res.statusCode).toBe(404);
      expect(res.json().error.code).toBe('MISTAKE_NOT_FOUND');
    }
    expect(await row(a.id, SC[0]!)).toEqual(before);
    expect(await row(b.id, SC[0]!)).toBeUndefined();
  });

  it('requires a bearer token', async () => {
    const res = await app.inject({ method: 'POST', url: `/v1/me/mistakes/${SC[0]}/mastered` });
    expect(res.statusCode).toBe(401);
  });
});

describe('GET /v1/me/mistakes/eligible', () => {
  it('filters mastered, excluded lesson and too-recent rows; oldest first; screen joined', async () => {
    const u = await newUser();
    const t = (min: number) => new Date(Date.now() - min * 60_000);
    await db.insert(userExerciseMistakes).values([
      { userId: u.id, screenId: SC[0]!, lessonId: L1, isLastCorrect: false, createdAt: t(30) },
      { userId: u.id, screenId: SC[1]!, lessonId: L1, isLastCorrect: false, createdAt: t(50) },
      { userId: u.id, screenId: SC[2]!, lessonId: L1, isLastCorrect: true, createdAt: t(60) },
      { userId: u.id, screenId: SC[3]!, lessonId: L2, isLastCorrect: false, createdAt: t(40) },
    ]);
    // exclude L2, before = 35 min ago → only SC[1] (50) qualifies; SC[0] (30) too recent
    let res = await eligible(
      u,
      `excludeLessonId=${L2}&before=${encodeURIComponent(t(35).toISOString())}`
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().map((r: { screen_id: string }) => r.screen_id)).toEqual([SC[1]]);

    // exclude L3 (none), before future: SC[1] (50), SC[3] (40), SC[0] (30); SC[2] mastered
    res = await eligible(u, `excludeLessonId=${L3}&before=${FUTURE}&limit=20`);
    const rows = res.json();
    expect(rows.map((r: { screen_id: string }) => r.screen_id)).toEqual([SC[1], SC[3], SC[0]]);
    expect(res.headers['x-total-count']).toBe('3');
    expect(rows[0].screens).toEqual({ screen_type: 'multiple_choice_single', content: CONTENT });
    expect(rows[0]).toMatchObject({ user_id: u.id, lesson_id: L1, rep_count: 1 });
    expect(typeof rows[0].created_at).toBe('string');

    // exclude L1 → only L2's SC[3]
    res = await eligible(u, `excludeLessonId=${L1}&before=${FUTURE}`);
    expect(res.json().map((r: { screen_id: string }) => r.screen_id)).toEqual([SC[3]]);
  });

  it('limit=2 with 3 matches → 2 rows and X-Total-Count 3; default limit is 2', async () => {
    const u = await newUser();
    await db.insert(userExerciseMistakes).values(
      [SC[0]!, SC[1]!, SC[2]!].map((screenId) => ({
        userId: u.id,
        screenId,
        lessonId: L1,
        isLastCorrect: false,
      }))
    );
    for (const q of ['&limit=2', '']) {
      const res = await eligible(u, `excludeLessonId=${L3}&before=${FUTURE}${q}`);
      expect(res.json()).toHaveLength(2);
      expect(res.headers['x-total-count']).toBe('3');
    }
  });

  it("never returns another user's rows", async () => {
    const a = await newUser();
    const b = await newUser();
    await put(a, SC[0]!, L1);
    const res = await eligible(b, `excludeLessonId=${L3}&before=${FUTURE}`);
    expect(res.json()).toEqual([]);
    expect(res.headers['x-total-count']).toBe('0');
  });

  it('validates the query', async () => {
    const u = await newUser();
    for (const q of [
      `before=${FUTURE}`,
      `excludeLessonId=${L1}&before=yesterday`,
      `excludeLessonId=${L1}&before=${FUTURE}&limit=21`,
      `excludeLessonId=${L1}&before=${FUTURE}&limit=0`,
    ]) {
      expect((await eligible(u, q)).statusCode).toBe(400);
    }
  });
});
