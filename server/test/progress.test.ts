import { randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  courses,
  lessons,
  quests,
  sections,
  topics,
  userActivities,
  userCourseProgress,
  userLessonProgress,
  userQuests,
  userStreaks,
  users,
} from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { getNextLessonId } from '../src/progress/service.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
const { db, pool } = createDb(TEST_DATABASE_URL);

/**
 * Fixture course (orders have gaps and rows are inserted out of order, so only `order`
 * decides the sequence):
 *   section 1 (order 10): topic A (order 1): L1 (1), L2 (5); topic B (order 7): L3 (2)
 *   section 2 (order 20): topic C (order 3): L4 (1), L5 (2), L6 (9)
 * A second course (section order 30) must never be reached from course 1.
 */
const C1 = randomUUID();
const C2 = randomUUID();
const S1 = randomUUID();
const S2 = randomUUID();
const S_OTHER = randomUUID();
const TA = randomUUID();
const TB = randomUUID();
const TC = randomUUID();
const T_OTHER = randomUUID();
const L = [0, 1, 2, 3, 4, 5, 6].map(() => randomUUID()); // L[1]..L[6]; L[0] = other course
const [L0, L1, L2, L3, L4, L5, L6] = L as [string, string, string, string, string, string, string];
/** A lesson attached to no topic (as after a content reseed moved it away): unplaceable. */
const L_DETACHED = randomUUID();

let userSeq = 0;
async function newUser() {
  const u = await createTestUser(`progress-${++userSeq}-${Date.now()}@example.com`);
  return { id: u.id, headers: { authorization: `Bearer ${u.token}` } };
}
type User = Awaited<ReturnType<typeof newUser>>;

const complete = (u: User, lessonId: string, localDate = '2026-11-08') =>
  app.inject({
    method: 'POST',
    url: `/v1/me/lessons/${lessonId}/complete`,
    headers: u.headers,
    payload: { localDate },
  });

const putTopic = (u: User, body: Record<string, string>) =>
  app.inject({
    method: 'PUT',
    url: '/v1/me/course-progress/current-topic',
    headers: u.headers,
    payload: body,
  });

const get = (u: User | null, url: string) =>
  app.inject({ method: 'GET', url, headers: u?.headers ?? {} });

async function courseRow(userId: string, courseId = C1) {
  const [row] = await db
    .select()
    .from(userCourseProgress)
    .where(and(eq(userCourseProgress.userId, userId), eq(userCourseProgress.courseId, courseId)));
  return row;
}

async function activityCount(userId: string, lessonId?: string) {
  const [row] = await db
    .select({ n: count() })
    .from(userActivities)
    .where(
      and(
        eq(userActivities.userId, userId),
        eq(userActivities.activityType, 'lesson_completed'),
        lessonId ? eq(userActivities.referenceId, lessonId) : undefined
      )
    );
  return row!.n;
}

async function questRows(userId: string) {
  return db.select().from(userQuests).where(eq(userQuests.userId, userId));
}

async function streak(userId: string) {
  const [row] = await db.select().from(userStreaks).where(eq(userStreaks.userId, userId));
  return row;
}

async function lessonProgress(userId: string, lessonId: string) {
  const [row] = await db
    .select()
    .from(userLessonProgress)
    .where(and(eq(userLessonProgress.userId, userId), eq(userLessonProgress.lessonId, lessonId)));
  return row;
}

let L1_PUBLISHED: string[];
let L2_PUBLISHED: string;

beforeAll(async () => {
  await resetDb();
  await db.insert(courses).values([
    { id: C1, name: 'progress fixture' },
    { id: C2, name: 'other course' },
  ]);
  await db.insert(sections).values([
    { id: S_OTHER, courseId: C2, name: 'other', sectionOrder: 30 },
    { id: S2, courseId: C1, name: 's2', sectionOrder: 20 },
    { id: S1, courseId: C1, name: 's1', sectionOrder: 10 },
  ]);
  await db.insert(topics).values([
    { id: TC, sectionId: S2, name: 'C', order: 3 },
    { id: T_OTHER, sectionId: S_OTHER, name: 'other', order: 1 },
    { id: TB, sectionId: S1, name: 'B', order: 7 },
    { id: TA, sectionId: S1, name: 'A', order: 1 },
  ]);
  await db.insert(lessons).values([
    { id: L6, topicId: TC, name: 'L6', order: 9 },
    { id: L0, topicId: T_OTHER, name: 'L0', order: 1 },
    { id: L2, topicId: TA, name: 'L2', order: 5 },
    { id: L4, topicId: TC, name: 'L4', order: 1 },
    { id: L3, topicId: TB, name: 'L3', order: 2 },
    { id: L5, topicId: TC, name: 'L5', order: 2 },
    { id: L1, topicId: TA, name: 'L1', order: 1 },
    { id: L_DETACHED, topicId: null, name: 'detached', order: 1 },
  ]);
  const inserted = await db
    .insert(quests)
    .values([
      { lessonId: L1, title: 'l1-a', questType: 'one_time', isPublished: true },
      { lessonId: L1, title: 'l1-b', questType: 'one_time', isPublished: true },
      { lessonId: L1, title: 'l1-draft', questType: 'one_time', isPublished: false },
      { lessonId: L2, title: 'l2-a', questType: 'one_time', isPublished: true },
    ])
    .returning({ id: quests.id, title: quests.title });
  L1_PUBLISHED = inserted
    .filter((q) => q.title.startsWith('l1-') && q.title !== 'l1-draft')
    .map((q) => q.id);
  L2_PUBLISHED = inserted.find((q) => q.title === 'l2-a')!.id;
  app = await testApp();
}, 60_000);

afterAll(async () => {
  await resetDb();
  await db.delete(courses).where(inArray(courses.id, [C1, C2]));
  await db.delete(lessons).where(eq(lessons.id, L_DETACHED));
  await app.close();
  await pool.end();
});

describe('getNextLessonId', () => {
  it('walks topic, topic boundary, section boundary and ends with null', async () => {
    expect(await getNextLessonId(db, L1)).toBe(L2);
    expect(await getNextLessonId(db, L2)).toBe(L3);
    expect(await getNextLessonId(db, L3)).toBe(L4);
    expect(await getNextLessonId(db, L4)).toBe(L5);
    expect(await getNextLessonId(db, L5)).toBe(L6);
    expect(await getNextLessonId(db, L6)).toBeNull();
    expect(await getNextLessonId(db, L0)).toBeNull();
    expect(await getNextLessonId(db, randomUUID())).toBeNull();
  });
});

describe('POST /v1/me/lessons/:lessonId/complete', () => {
  it('requires a bearer session', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/v1/me/lessons/${L1}/complete`,
      payload: { localDate: '2026-11-08' },
    });
    expect(res.statusCode).toBe(401);
  });

  it('validates the lesson id and localDate', async () => {
    const u = await newUser();
    for (const localDate of ['2026-11-8', '2026-11-08T00:00:00Z', '', '2026-13-40']) {
      const res = await complete(u, L1, localDate);
      expect(res.statusCode, localDate).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION');
    }
    const missing = await app.inject({
      method: 'POST',
      url: `/v1/me/lessons/${L1}/complete`,
      headers: u.headers,
      payload: {},
    });
    expect(missing.statusCode).toBe(400);
    expect((await complete(u, 'nope')).statusCode).toBe(400);
    expect(await lessonProgress(u.id, L1)).toBeUndefined();
  });

  it('returns 404 LESSON_NOT_FOUND for an unknown lesson', async () => {
    const u = await newUser();
    const res = await complete(u, randomUUID());
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('LESSON_NOT_FOUND');
    expect(await activityCount(u.id)).toBe(0);
  });

  it('first completion: progress row, quests, activity, pointer and active day', async () => {
    const u = await newUser();
    const res = await complete(u, L1);
    expect(res.statusCode).toBe(204);
    expect(res.body).toBe('');

    const lp = await lessonProgress(u.id, L1);
    expect(lp?.isCompleted).toBe(true);
    expect(lp?.completedAt).toBeInstanceOf(Date);
    const qs = await questRows(u.id);
    expect(qs.map((q) => q.questId).sort()).toEqual([...L1_PUBLISHED].sort());
    expect(qs.every((q) => q.status === 'available' && q.unlockedAt instanceof Date)).toBe(true);
    expect(await activityCount(u.id, L1)).toBe(1);
    const row = await courseRow(u.id);
    expect(row).toMatchObject({
      currentLessonId: L2,
      currentTopicId: TA,
      currentSectionId: S1,
      completedAt: null,
    });
    expect(await streak(u.id)).toMatchObject({ activeDays: 1, lastActivityDate: '2026-11-08' });
  });

  it('moves the pointer across topic and section boundaries', async () => {
    const u = await newUser();
    await complete(u, L1);
    await complete(u, L2);
    expect(await courseRow(u.id)).toMatchObject({
      currentLessonId: L3,
      currentTopicId: TB,
      currentSectionId: S1,
    });
    await complete(u, L3);
    expect(await courseRow(u.id)).toMatchObject({
      currentLessonId: L4,
      currentTopicId: TC,
      currentSectionId: S2,
    });
  });

  it('completing the last lesson marks the course complete', async () => {
    const u = await newUser();
    for (const l of [L1, L2, L3, L4, L5, L6]) expect((await complete(u, l)).statusCode).toBe(204);
    const row = await courseRow(u.id);
    expect(row?.completedAt).toBeInstanceOf(Date);
    expect(row?.currentLessonId).toBeNull();
    expect(row?.currentTopicId).toBe(TC);
    expect(row?.currentSectionId).toBe(S2);
  });

  it('completing a lesson twice logs one activity and unlocks quests once', async () => {
    const u = await newUser();
    expect((await complete(u, L1)).statusCode).toBe(204);
    expect((await complete(u, L1)).statusCode).toBe(204);
    expect(await activityCount(u.id, L1)).toBe(1);
    expect(await questRows(u.id)).toHaveLength(L1_PUBLISHED.length);
  });

  it('two concurrent completions log one activity', async () => {
    const u = await newUser();
    const results = await Promise.all([complete(u, L1), complete(u, L1), complete(u, L1)]);
    expect(results.map((r) => r.statusCode)).toEqual([204, 204, 204]);
    expect(await activityCount(u.id, L1)).toBe(1);
    expect(await questRows(u.id)).toHaveLength(L1_PUBLISHED.length);
    expect((await streak(u.id))?.activeDays).toBe(1);
  });

  it('concurrent first completions of different lessons are serialized per user', async () => {
    const u = await newUser();
    const results = await Promise.all([complete(u, L1), complete(u, L2), complete(u, L3)]);
    expect(results.map((r) => r.statusCode)).toEqual([204, 204, 204]);
    expect(await courseRow(u.id)).toMatchObject({ currentLessonId: L4, completedAt: null });
    expect(await activityCount(u.id)).toBe(3);
    expect((await streak(u.id))?.activeDays).toBe(1);
  });

  it('counts an active day once per client-local date', async () => {
    const u = await newUser();
    expect((await streak(u.id))?.activeDays).toBe(0);
    await complete(u, L1, '2026-11-08');
    await complete(u, L2, '2026-11-08');
    expect(await streak(u.id)).toMatchObject({ activeDays: 1, lastActivityDate: '2026-11-08' });
    await complete(u, L3, '2026-11-09');
    expect(await streak(u.id)).toMatchObject({ activeDays: 2, lastActivityDate: '2026-11-09' });
  });

  it('a replay has no side effects', async () => {
    const u = await newUser();
    for (const l of [L1, L2, L3]) await complete(u, l, '2026-11-08');
    const lpBefore = await lessonProgress(u.id, L1);
    const questsBefore = (await questRows(u.id)).length;
    const activitiesBefore = await activityCount(u.id);
    const streakBefore = await streak(u.id);

    expect((await complete(u, L1, '2026-11-10')).statusCode).toBe(204);

    expect((await courseRow(u.id))?.currentLessonId).toBe(L4);
    expect((await lessonProgress(u.id, L1))?.completedAt).toEqual(lpBefore?.completedAt);
    expect(await activityCount(u.id)).toBe(activitiesBefore);
    expect(await streak(u.id)).toEqual(streakBefore);
    expect(await questRows(u.id)).toHaveLength(questsBefore);
  });

  it('a replay after the course is complete leaves it complete', async () => {
    const u = await newUser();
    for (const l of [L1, L2, L3, L4, L5, L6]) await complete(u, l);
    const before = await courseRow(u.id);
    await complete(u, L2, '2026-11-12');
    await complete(u, L6, '2026-11-12');
    const after = await courseRow(u.id);
    expect(after?.completedAt).toEqual(before?.completedAt);
    expect(after?.currentLessonId).toBeNull();
  });

  it('moves the pointer forward only', async () => {
    const u = await newUser();
    await complete(u, L4); // no row yet -> pointer at L5
    expect((await courseRow(u.id))?.currentLessonId).toBe(L5);

    // L2 was skipped earlier (e.g. QA skip): its first completion must not move the pointer back.
    expect((await complete(u, L2)).statusCode).toBe(204);
    expect(await courseRow(u.id)).toMatchObject({
      currentLessonId: L5,
      currentTopicId: TC,
      currentSectionId: S2,
      completedAt: null,
    });
    expect((await questRows(u.id)).map((q) => q.questId)).toContain(L2_PUBLISHED);
    expect(await activityCount(u.id, L2)).toBe(1);
  });

  it('a first completion of the last lesson before the pointer reaches it does not end the course', async () => {
    const u = await newUser();
    await complete(u, L1); // pointer at L2
    expect((await complete(u, L6)).statusCode).toBe(204);
    const row = await courseRow(u.id);
    expect(row?.completedAt).toBeNull();
    expect(row?.currentLessonId).toBe(L2);
    expect(await activityCount(u.id, L6)).toBe(1);
  });

  it('sets the pointer on a row created by PUT current-topic', async () => {
    const u = await newUser();
    expect((await putTopic(u, { courseId: C1, topicId: TA, sectionId: S1 })).statusCode).toBe(204);
    await complete(u, L3);
    expect(await courseRow(u.id)).toMatchObject({
      currentLessonId: L4,
      currentTopicId: TC,
      currentSectionId: S2,
    });
  });
});

describe('unresolvable course pointer', () => {
  async function userWithPointerAt(lessonId: string) {
    const u = await newUser();
    await db
      .insert(userCourseProgress)
      .values({
        userId: u.id,
        courseId: C1,
        currentTopicId: TA,
        currentSectionId: S1,
        currentLessonId: lessonId,
      });
    return u;
  }

  it('moves an unresolvable pointer to the resolvable next lesson', async () => {
    const u = await userWithPointerAt(L_DETACHED);
    expect((await complete(u, L1)).statusCode).toBe(204);
    expect(await courseRow(u.id)).toMatchObject({ currentLessonId: L2, completedAt: null });
  });

  it('never ends the course from an unresolvable pointer', async () => {
    for (const pointer of [L_DETACHED, L0 /* a lesson of another course */]) {
      const u = await userWithPointerAt(pointer);
      expect((await complete(u, L6)).statusCode).toBe(204);
      expect(await courseRow(u.id)).toMatchObject({ currentLessonId: pointer, completedAt: null });
      expect(await activityCount(u.id, L6)).toBe(1);
    }
  });
});

describe('missing profile row', () => {
  it('complete lesson and PUT current-topic return 401 and write nothing', async () => {
    const u = await newUser();
    await db.delete(users).where(eq(users.id, u.id));

    const res = await complete(u, L1);
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('UNAUTHORIZED');
    const put = await putTopic(u, { courseId: C1, topicId: TA, sectionId: S1 });
    expect(put.statusCode).toBe(401);
    expect(put.json().error.code).toBe('UNAUTHORIZED');

    expect(await lessonProgress(u.id, L1)).toBeUndefined();
    expect(await courseRow(u.id)).toBeUndefined();
    expect(await activityCount(u.id)).toBe(0);
    expect(await questRows(u.id)).toHaveLength(0);
  });
});

describe('GET /v1/me/lesson-progress', () => {
  it('filters completions by the client-local day window [from, to)', async () => {
    const u = await newUser();
    await db.insert(userLessonProgress).values([
      {
        userId: u.id,
        lessonId: L1,
        isCompleted: true,
        completedAt: new Date('2026-11-08T04:30:00Z'),
      },
      {
        userId: u.id,
        lessonId: L2,
        isCompleted: true,
        completedAt: new Date('2026-11-07T04:59:00Z'),
      },
      {
        userId: u.id,
        lessonId: L3,
        isCompleted: true,
        completedAt: new Date('2026-11-07T05:00:00Z'),
      },
      {
        userId: u.id,
        lessonId: L4,
        isCompleted: true,
        completedAt: new Date('2026-11-08T05:00:00Z'),
      },
      {
        userId: u.id,
        lessonId: L5,
        isCompleted: false,
        completedAt: new Date('2026-11-07T12:00:00Z'),
      },
    ]);
    const res = await get(
      u,
      '/v1/me/lesson-progress?completed=true&from=2026-11-07T05:00:00Z&to=2026-11-08T05:00:00Z'
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ lesson_id: string; completed_at: string }[]>();
    expect(body.map((r) => r.lesson_id).sort()).toEqual([L1, L3].sort());
    expect(body.find((r) => r.lesson_id === L1)).toEqual({
      lesson_id: L1,
      completed_at: '2026-11-08T04:30:00.000Z',
    });
  });

  it('validates the query', async () => {
    const u = await newUser();
    for (const q of [
      'from=2026-11-07T05:00:00Z&to=2026-11-08T05:00:00Z',
      'completed=false&from=2026-11-07T05:00:00Z&to=2026-11-08T05:00:00Z',
      'completed=true&from=yesterday&to=2026-11-08T05:00:00Z',
      'completed=true&from=2026-11-07T05:00:00Z',
    ]) {
      const res = await get(u, `/v1/me/lesson-progress?${q}`);
      expect(res.statusCode, q).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION');
    }
  });
});

describe('PUT /v1/me/course-progress/current-topic', () => {
  it('creates then updates the single row and leaves current_lesson_id unchanged', async () => {
    const u = await newUser();
    expect((await putTopic(u, { courseId: C1, topicId: TA, sectionId: S1 })).statusCode).toBe(204);
    expect(await courseRow(u.id)).toMatchObject({
      currentTopicId: TA,
      currentSectionId: S1,
      currentLessonId: null,
      completedAt: null,
    });
    await complete(u, L1); // pointer -> L2
    const res = await putTopic(u, { courseId: C1, topicId: TC, sectionId: S2 });
    expect(res.statusCode).toBe(204);
    expect(res.body).toBe('');
    const rows = await db
      .select()
      .from(userCourseProgress)
      .where(eq(userCourseProgress.userId, u.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      currentTopicId: TC,
      currentSectionId: S2,
      currentLessonId: L2,
    });
  });

  it('rejects a topic of another section or a section of another course', async () => {
    const u = await newUser();
    for (const body of [
      { courseId: C1, topicId: TC, sectionId: S1 },
      { courseId: C1, topicId: T_OTHER, sectionId: S_OTHER },
      { courseId: C2, topicId: TA, sectionId: S1 },
      { courseId: C1, topicId: randomUUID(), sectionId: S1 },
      { courseId: C1, topicId: 'nope', sectionId: S1 },
      { courseId: C1, sectionId: S1 },
    ]) {
      const res = await putTopic(u, body as Record<string, string>);
      expect(res.statusCode, JSON.stringify(body)).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION');
    }
    expect(await courseRow(u.id)).toBeUndefined();
  });
});

describe('GET /v1/me/course-progress', () => {
  it('lists all rows of this user only, or the one row for courseId', async () => {
    const a = await newUser();
    const b = await newUser();
    await putTopic(a, { courseId: C1, topicId: TA, sectionId: S1 });
    await putTopic(a, { courseId: C2, topicId: T_OTHER, sectionId: S_OTHER });
    await putTopic(b, { courseId: C1, topicId: TB, sectionId: S1 });

    const all = await get(a, '/v1/me/course-progress');
    expect(all.statusCode).toBe(200);
    const rows = all.json<Record<string, unknown>[]>();
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.user_id === a.id)).toBe(true);
    expect(rows.map((r) => r.course_id).sort()).toEqual([C1, C2].sort());
    expect(Object.keys(rows[0]!).sort()).toEqual(
      [
        'user_id',
        'course_id',
        'completed_at',
        'current_section_id',
        'current_topic_id',
        'current_lesson_id',
      ].sort()
    );

    const one = await get(a, `/v1/me/course-progress?courseId=${C2}`);
    expect(one.json()).toEqual([
      {
        user_id: a.id,
        course_id: C2,
        completed_at: null,
        current_section_id: S_OTHER,
        current_topic_id: T_OTHER,
        current_lesson_id: null,
      },
    ]);
    expect((await get(a, '/v1/me/course-progress?courseId=nope')).statusCode).toBe(400);
  });
});

describe('GET /v1/me/streak', () => {
  it('returns [] without a streak row and the single own row otherwise', async () => {
    const u = await newUser();
    const res = await get(u, '/v1/me/streak');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([
      {
        user_id: u.id,
        current_streak: 0,
        longest_streak: 0,
        last_activity_date: null,
        milestone_celebrated: null,
        active_days: 0,
      },
    ]);
    await db.delete(userStreaks).where(eq(userStreaks.userId, u.id));
    expect((await get(u, '/v1/me/streak')).json()).toEqual([]);
  });
});

describe('IDOR', () => {
  it("user B never sees user A's progress rows", async () => {
    const a = await newUser();
    const b = await newUser();
    await complete(a, L1);
    await db.delete(userStreaks).where(eq(userStreaks.userId, b.id));

    expect((await get(b, '/v1/me/course-progress')).json()).toEqual([]);
    expect((await get(b, `/v1/me/course-progress?courseId=${C1}`)).json()).toEqual([]);
    expect(
      (
        await get(
          b,
          '/v1/me/lesson-progress?completed=true&from=2000-01-01T00:00:00Z&to=2100-01-01T00:00:00Z'
        )
      ).json()
    ).toEqual([]);
    expect((await get(b, '/v1/me/streak')).json()).toEqual([]);
  });

  it('requires a bearer session on every read route', async () => {
    for (const url of [
      '/v1/me/course-progress',
      '/v1/me/lesson-progress?completed=true&from=2026-11-07T05:00:00Z&to=2026-11-08T05:00:00Z',
      '/v1/me/streak',
    ]) {
      expect((await get(null, url)).statusCode, url).toBe(401);
    }
  });
});
