import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { runSeeds } from '../db/seed.js';
import { lessons, quests, screens, sections, topics } from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
let auth: { authorization: string };
const { db, pool } = createDb(TEST_DATABASE_URL);

const get = (url: string, headers: Record<string, string> = auth) =>
  app.inject({ method: 'GET', url, headers });

let courseId: string;
let sectionRows: { id: string }[];
let lessonId: string;
let questLessonId: string;

beforeAll(async () => {
  await resetDb();
  await runSeeds(db, { content: true, e2e: false });
  app = await testApp();
  const user = await createTestUser('content@example.com');
  auth = { authorization: `Bearer ${user.token}` };

  const [first] = await db.select().from(sections).limit(1);
  courseId = first!.courseId!;
  sectionRows = await db
    .select({ id: sections.id })
    .from(sections)
    .where(eq(sections.courseId, courseId))
    .orderBy(asc(sections.sectionOrder));
  const [lesson] = await db.select().from(lessons).limit(1);
  lessonId = lesson!.id;
  questLessonId = lessonId;
  await db.insert(quests).values([
    { lessonId, title: 'pub-1', questType: 'one_time', isPublished: true },
    { lessonId, title: 'pub-2', questType: 'one_time', isPublished: true },
    { lessonId, title: 'draft', questType: 'one_time', isPublished: false },
  ]);
}, 60_000);

afterAll(async () => {
  await db.delete(quests).where(eq(quests.lessonId, questLessonId));
  await app.close();
  await pool.end();
});

describe('content routes', () => {
  it('requires a bearer session on every route', async () => {
    for (const url of [
      `/v1/sections?courseId=${courseId}`,
      `/v1/topics?id=${lessonId}`,
      `/v1/lessons?id=${lessonId}`,
      `/v1/screens?lessonId=${lessonId}`,
      `/v1/quests/count?lessonId=${lessonId}`,
    ]) {
      expect((await get(url, {})).statusCode, url).toBe(401);
    }
  });

  it('lists sections by section_order with snake_case columns', async () => {
    const res = await get(`/v1/sections?courseId=${courseId}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ id: string; course_id: string; section_order: number }[]>();
    expect(body.map((s) => s.id)).toEqual(sectionRows.map((s) => s.id));
    expect(body[0]).toHaveProperty('section_order');
    expect(body[0]!.course_id).toBe(courseId);
    const orders = body.map((s) => s.section_order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('rejects a non-UUID courseId', async () => {
    const res = await get('/v1/sections?courseId=nope');
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION');
  });

  it('lists topics for several sections ordered by "order"', async () => {
    const ids = sectionRows.slice(0, 2).map((s) => s.id);
    const res = await get(`/v1/topics?sectionIds=${ids.join(',')}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ section_id: string; order: number }[]>();
    const expected = await db
      .select()
      .from(topics)
      .where(inArray(topics.sectionId, ids))
      .orderBy(asc(topics.order));
    expect(body.length).toBe(expected.length);
    expect(body.length).toBeGreaterThan(0);
    expect(new Set(body.map((t) => t.section_id))).toEqual(new Set(ids));
    const orders = body.map((t) => t.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('supports sectionId and id filters for topics', async () => {
    const [t] = await db.select().from(topics).limit(1);
    const bySection = await get(`/v1/topics?sectionId=${t!.sectionId}`);
    expect(bySection.json<{ id: string }[]>().some((x) => x.id === t!.id)).toBe(true);
    const byId = await get(`/v1/topics?id=${t!.id}`);
    expect(byId.json()).toHaveLength(1);
  });

  it('rejects topics with zero or two filters', async () => {
    for (const url of [
      '/v1/topics',
      `/v1/topics?sectionId=${sectionRows[0]!.id}&id=${sectionRows[0]!.id}`,
      `/v1/topics?sectionId=${sectionRows[0]!.id}&sectionIds=${sectionRows[0]!.id}`,
    ]) {
      const res = await get(url);
      expect(res.statusCode, url).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION');
    }
  });

  it('returns [] for empty CSV params', async () => {
    for (const url of ['/v1/topics?sectionIds=', '/v1/lessons?topicIds=']) {
      const res = await get(url);
      expect(res.statusCode, url).toBe(200);
      expect(res.json()).toEqual([]);
    }
  });

  it('rejects a bad id inside a CSV and more than 200 ids', async () => {
    expect((await get('/v1/topics?sectionIds=abc')).statusCode).toBe(400);
    const many = Array.from({ length: 201 }, () => lessonId).join(',');
    expect((await get(`/v1/lessons?topicIds=${many}`)).statusCode).toBe(400);
  });

  it('lists lessons by topicIds ordered by "order"', async () => {
    const tops = await db.select().from(topics).limit(2);
    const ids = tops.map((t) => t.id);
    const res = await get(`/v1/lessons?topicIds=${ids.join(',')}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ topic_id: string; order: number; lesson_type: string }[]>();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toHaveProperty('lesson_type');
    const orders = body.map((l) => l.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('returns one lesson by id and [] for an unknown id', async () => {
    const one = await get(`/v1/lessons?id=${lessonId}`);
    expect(one.json<{ id: string }[]>().map((l) => l.id)).toEqual([lessonId]);
    const none = await get('/v1/lessons?id=11111111-1111-4111-8111-111111111111');
    expect(none.statusCode).toBe(200);
    expect(none.json()).toEqual([]);
  });

  it('lists screens by screen_order with JSON content', async () => {
    const [{ lessonId: withScreens }] = (await db
      .select({ lessonId: screens.lessonId })
      .from(screens)
      .limit(1)) as [{ lessonId: string }];
    const res = await get(`/v1/screens?lessonId=${withScreens}`);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ screen_order: number; screen_type: string; content: unknown }[]>();
    expect(body.length).toBeGreaterThan(0);
    expect(typeof body[0]!.content).toBe('object');
    const orders = body.map((s) => s.screen_order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    const expected = await db
      .select()
      .from(screens)
      .where(and(eq(screens.lessonId, withScreens)));
    expect(body.length).toBe(expected.length);
  });

  it('counts only published quests', async () => {
    const res = await get(`/v1/quests/count?lessonId=${questLessonId}`);
    expect(res.statusCode).toBe(200);
    const published = await db
      .select()
      .from(quests)
      .where(and(eq(quests.lessonId, questLessonId), eq(quests.isPublished, true)));
    expect(res.json()).toEqual({ count: published.length });
    expect(published.length).toBeGreaterThanOrEqual(2);
  });
});
