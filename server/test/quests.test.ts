import { randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  courses,
  lessons,
  quests,
  requestKeys,
  sections,
  topics,
  userActivities,
  userQuests,
} from '../db/schema/index.js';
import { createDb } from '../src/db/client.js';
import { createTestUser, resetDb, testApp, TEST_DATABASE_URL } from './helpers.js';

let app: FastifyInstance;
const { db, pool } = createDb(TEST_DATABASE_URL);

const C = randomUUID();
const S = randomUUID();
const T = randomUUID();
const L = randomUUID();
const Q_ONE = randomUUID(); // one_time, target 1
const Q_THREE = randomUUID(); // countable, target 3
const Q_MAX = randomUUID(); // countable, target 18
const Q_NO_LESSON = randomUUID(); // lesson_id NULL
const Q_DRAFT = randomUUID(); // unpublished from the start
const EXTRA = [0, 1, 2, 3, 4, 5].map(() => randomUUID()); // for cap tests

let userSeq = 0;
async function newUser() {
  const u = await createTestUser(`quests-${++userSeq}-${Date.now()}@example.com`);
  return { id: u.id, headers: { authorization: `Bearer ${u.token}` } };
}
type User = Awaited<ReturnType<typeof newUser>>;

type Action = 'add' | 'pause' | 'archive' | 'unarchive' | 'repeat' | 'log-rep' | 'undo-rep';
const act = (u: User, questId: string, action: Action) =>
  app.inject({ method: 'POST', url: `/v1/me/quests/${questId}/${action}`, headers: u.headers });

const actKey = (u: User, questId: string, action: Action, key: string) =>
  app.inject({
    method: 'POST',
    url: `/v1/me/quests/${questId}/${action}`,
    headers: { ...u.headers, 'idempotency-key': key },
  });

const get = (u: User, url: string) => app.inject({ method: 'GET', url, headers: u.headers });

type Unlock = Partial<typeof userQuests.$inferInsert>;
async function unlock(u: User, questId: string, values: Unlock = {}) {
  await db
    .insert(userQuests)
    .values({ userId: u.id, questId, status: 'available', unlockedAt: new Date(), ...values });
}

async function row(userId: string, questId: string) {
  const [r] = await db
    .select()
    .from(userQuests)
    .where(and(eq(userQuests.userId, userId), eq(userQuests.questId, questId)));
  return r;
}

async function activities(userId: string, questId?: string) {
  const rows = await db
    .select({ type: userActivities.activityType, ref: userActivities.referenceId })
    .from(userActivities)
    .where(
      and(
        eq(userActivities.userId, userId),
        questId ? eq(userActivities.referenceId, questId) : undefined
      )
    )
    .orderBy(userActivities.createdAt);
  return rows.map((r) => r.type);
}

async function activeCount(userId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(userQuests)
    .where(and(eq(userQuests.userId, userId), eq(userQuests.status, 'active')));
  return r!.n;
}

function expectError(
  res: { statusCode: number; json: () => { error: { code: string } } },
  status: number,
  code: string
) {
  expect(res.statusCode).toBe(status);
  expect(res.json().error.code).toBe(code);
}

beforeAll(async () => {
  await resetDb();
  await db.insert(courses).values({ id: C, name: 'quests fixture' });
  await db.insert(sections).values({ id: S, courseId: C, name: 's', sectionOrder: 1 });
  await db.insert(topics).values({ id: T, sectionId: S, name: 't', order: 1 });
  await db.insert(lessons).values({ id: L, topicId: T, name: 'Quest lesson', order: 1 });
  await db.insert(quests).values([
    {
      id: Q_ONE,
      lessonId: L,
      title: 'one',
      description: 'd1',
      guidance: 'g1',
      tips: ['t1', 't2'],
      questType: 'one_time',
      targetReps: 1,
      displayOrder: 1,
      isPublished: true,
    },
    {
      id: Q_THREE,
      lessonId: L,
      title: 'three',
      questType: 'countable',
      targetReps: 3,
      displayOrder: 2,
      isPublished: true,
    },
    {
      id: Q_MAX,
      lessonId: L,
      title: 'max',
      questType: 'countable',
      targetReps: 18,
      isPublished: true,
    },
    {
      id: Q_NO_LESSON,
      lessonId: null,
      title: 'orphan',
      questType: 'one_time',
      isPublished: true,
    },
    { id: Q_DRAFT, lessonId: L, title: 'draft', questType: 'one_time', isPublished: false },
    ...EXTRA.map((id, i) => ({
      id,
      lessonId: L,
      title: `extra-${i}`,
      questType: 'one_time',
      isPublished: true,
    })),
  ]);
  app = await testApp();
}, 60_000);

afterAll(async () => {
  await resetDb();
  await db
    .delete(quests)
    .where(inArray(quests.id, [Q_ONE, Q_THREE, Q_MAX, Q_NO_LESSON, Q_DRAFT, ...EXTRA]));
  await db.delete(courses).where(eq(courses.id, C));
  await app.close();
  await pool.end();
});

describe('auth and validation', () => {
  it('requires a bearer session', async () => {
    const res = await app.inject({ method: 'POST', url: `/v1/me/quests/${Q_ONE}/add` });
    expect(res.statusCode).toBe(401);
    const list = await app.inject({ method: 'GET', url: '/v1/me/quests' });
    expect(list.statusCode).toBe(401);
  });

  it('rejects a bad quest id and an unknown status filter', async () => {
    const u = await newUser();
    expectError(await act(u, 'not-a-uuid', 'add'), 400, 'VALIDATION');
    expectError(await get(u, '/v1/me/quests?status=archived'), 400, 'VALIDATION');
  });

  it('unknown action → 404', async () => {
    const u = await newUser();
    const res = await app.inject({
      method: 'POST',
      url: `/v1/me/quests/${Q_ONE}/delete`,
      headers: u.headers,
    });
    expect(res.statusCode).toBe(404);
  });
});

describe('add', () => {
  it('no row → 404 QUEST_NOT_UNLOCKED', async () => {
    const u = await newUser();
    const res = await act(u, Q_ONE, 'add');
    expectError(res, 404, 'QUEST_NOT_UNLOCKED');
    expect(res.json().error.message).toBe('quest not unlocked');
  });

  it('available → active with timestamps and quest_added', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { progressReps: 1 });
    expect((await act(u, Q_THREE, 'add')).statusCode).toBe(204);
    const r = await row(u.id, Q_THREE);
    expect(r).toMatchObject({ status: 'active', progressReps: 1, completedAt: null });
    expect(r!.currentAddedAt).toBeInstanceOf(Date);
    expect(r!.firstAddedAt).toBeInstanceOf(Date);
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_added']);
  });

  it('keeps first_added_at; resets a completed cycle', async () => {
    const u = await newUser();
    const first = new Date('2026-01-01T00:00:00Z');
    await unlock(u, Q_THREE, {
      status: 'archived',
      progressReps: 3,
      timesCompleted: 1,
      completedAt: new Date('2026-02-01T00:00:00Z'),
      firstAddedAt: first,
    });
    expect((await act(u, Q_THREE, 'add')).statusCode).toBe(204);
    const r = await row(u.id, Q_THREE);
    expect(r).toMatchObject({
      status: 'active',
      progressReps: 0,
      completedAt: null,
      timesCompleted: 1,
      firstAddedAt: first,
    });
    expect(r!.currentAddedAt!.getTime()).toBeGreaterThan(first.getTime());
  });

  it('already active → no-op, no activity', async () => {
    const u = await newUser();
    const added = new Date('2026-03-01T00:00:00Z');
    await unlock(u, Q_ONE, { status: 'active', currentAddedAt: added });
    expect((await act(u, Q_ONE, 'add')).statusCode).toBe(204);
    expect((await row(u.id, Q_ONE))!.currentAddedAt).toEqual(added);
    expect(await activities(u.id)).toEqual([]);
  });

  it('sixth add → 409 QUEST_CAP_REACHED', async () => {
    const u = await newUser();
    for (const id of EXTRA) await unlock(u, id);
    for (const id of EXTRA.slice(0, 5)) expect((await act(u, id, 'add')).statusCode).toBe(204);
    const res = await act(u, EXTRA[5]!, 'add');
    expectError(res, 409, 'QUEST_CAP_REACHED');
    expect(res.json().error.message).toBe('active quest cap reached');
    expect(await activeCount(u.id)).toBe(5);
    expect((await row(u.id, EXTRA[5]!))!.status).toBe('available');
  });

  it('cap race: 4 active + two concurrent adds → one 204, one 409, 5 active', async () => {
    const u = await newUser();
    for (const id of EXTRA.slice(0, 4)) await unlock(u, id, { status: 'active' });
    await unlock(u, EXTRA[4]!);
    await unlock(u, EXTRA[5]!);
    const results = await Promise.all([act(u, EXTRA[4]!, 'add'), act(u, EXTRA[5]!, 'add')]);
    const codes = results.map((r) => r.statusCode).sort();
    expect(codes).toEqual([204, 409]);
    expect(results.find((r) => r.statusCode === 409)!.json().error.code).toBe('QUEST_CAP_REACHED');
    expect(await activeCount(u.id)).toBe(5);
  });
});

describe('pause', () => {
  it('missing row and non-active → 409 QUEST_NOT_ACTIVE', async () => {
    const u = await newUser();
    const res = await act(u, Q_THREE, 'pause');
    expectError(res, 409, 'QUEST_NOT_ACTIVE');
    expect(res.json().error.message).toBe('quest not active');
    await unlock(u, Q_THREE);
    expectError(await act(u, Q_THREE, 'pause'), 409, 'QUEST_NOT_ACTIVE');
  });

  it('completed → 409 QUEST_COMPLETED', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active', progressReps: 3 });
    const res = await act(u, Q_THREE, 'pause');
    expectError(res, 409, 'QUEST_COMPLETED');
    expect(res.json().error.message).toBe('cannot pause a completed quest');
  });

  it('active, incomplete → available, keeps progress, quest_paused', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active', progressReps: 2 });
    expect((await act(u, Q_THREE, 'pause')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({ status: 'available', progressReps: 2 });
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_paused']);
  });
});

describe('archive', () => {
  it('missing or already archived → 409 QUEST_NOT_ARCHIVABLE', async () => {
    const u = await newUser();
    const res = await act(u, Q_ONE, 'archive');
    expectError(res, 409, 'QUEST_NOT_ARCHIVABLE');
    expect(res.json().error.message).toBe('quest not found or already archived');
    await unlock(u, Q_ONE, { status: 'archived' });
    expectError(await act(u, Q_ONE, 'archive'), 409, 'QUEST_NOT_ARCHIVABLE');
  });

  it('any other status (incl. completed active) → archived, quest_archived', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active', progressReps: 3, completedAt: new Date() });
    await unlock(u, Q_ONE);
    expect((await act(u, Q_THREE, 'archive')).statusCode).toBe(204);
    expect((await act(u, Q_ONE, 'archive')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({ status: 'archived', progressReps: 3 });
    expect((await row(u.id, Q_ONE))!.status).toBe('archived');
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_archived']);
  });

  it('works on a quest that was unpublished after unlock', async () => {
    const u = await newUser();
    await unlock(u, Q_DRAFT, { status: 'active' });
    expect((await act(u, Q_DRAFT, 'archive')).statusCode).toBe(204);
    expect((await row(u.id, Q_DRAFT))!.status).toBe('archived');
  });
});

describe('unarchive', () => {
  it('not archived (or missing) → 409 QUEST_NOT_ARCHIVED', async () => {
    const u = await newUser();
    const res = await act(u, Q_ONE, 'unarchive');
    expectError(res, 409, 'QUEST_NOT_ARCHIVED');
    expect(res.json().error.message).toBe('quest not archived');
    await unlock(u, Q_ONE, { status: 'active' });
    expectError(await act(u, Q_ONE, 'unarchive'), 409, 'QUEST_NOT_ARCHIVED');
  });

  it('archived completed → available with reset cycle; partial keeps progress', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, {
      status: 'archived',
      progressReps: 3,
      timesCompleted: 2,
      completedAt: new Date(),
    });
    await unlock(u, Q_MAX, { status: 'archived', progressReps: 4 });
    expect((await act(u, Q_THREE, 'unarchive')).statusCode).toBe(204);
    expect((await act(u, Q_MAX, 'unarchive')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({
      status: 'available',
      progressReps: 0,
      completedAt: null,
      timesCompleted: 2,
    });
    expect(await row(u.id, Q_MAX)).toMatchObject({ status: 'available', progressReps: 4 });
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_unarchived']);
  });
});

describe('repeat', () => {
  it('missing or not active → 409 QUEST_NOT_ACTIVE', async () => {
    const u = await newUser();
    expectError(await act(u, Q_THREE, 'repeat'), 409, 'QUEST_NOT_ACTIVE');
    await unlock(u, Q_THREE, { status: 'available', progressReps: 3 });
    expectError(await act(u, Q_THREE, 'repeat'), 409, 'QUEST_NOT_ACTIVE');
  });

  it('incomplete → 409 QUEST_NOT_COMPLETE', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active', progressReps: 2 });
    const res = await act(u, Q_THREE, 'repeat');
    expectError(res, 409, 'QUEST_NOT_COMPLETE');
    expect(res.json().error.message).toBe('quest not complete');
  });

  it('completed → fresh cycle, quest_repeated', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, {
      status: 'active',
      progressReps: 3,
      timesCompleted: 1,
      totalReps: 3,
      completedAt: new Date(),
    });
    expect((await act(u, Q_THREE, 'repeat')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({
      status: 'active',
      progressReps: 0,
      completedAt: null,
      timesCompleted: 1,
      totalReps: 3,
    });
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_repeated']);
  });
});

describe('log-rep and undo-rep', () => {
  it('missing or not active → 409 QUEST_NOT_ACTIVE', async () => {
    const u = await newUser();
    expectError(await act(u, Q_THREE, 'log-rep'), 409, 'QUEST_NOT_ACTIVE');
    expectError(await act(u, Q_THREE, 'undo-rep'), 409, 'QUEST_NOT_ACTIVE');
    await unlock(u, Q_THREE, { status: 'archived', progressReps: 1 });
    expectError(await act(u, Q_THREE, 'log-rep'), 409, 'QUEST_NOT_ACTIVE');
    expectError(await act(u, Q_THREE, 'undo-rep'), 409, 'QUEST_NOT_ACTIVE');
  });

  it('log-rep to target completes once; undo reverses both', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    for (let i = 0; i < 2; i++) expect((await act(u, Q_THREE, 'log-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({
      progressReps: 2,
      totalReps: 2,
      timesCompleted: 0,
      completedAt: null,
    });
    expect((await act(u, Q_THREE, 'log-rep')).statusCode).toBe(204);
    const done = await row(u.id, Q_THREE);
    expect(done).toMatchObject({ progressReps: 3, totalReps: 3, timesCompleted: 1 });
    expect(done!.completedAt).toBeInstanceOf(Date);

    // Past the target: counts the rep but does not complete again.
    expect((await act(u, Q_THREE, 'log-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({ progressReps: 4, timesCompleted: 1 });
    expect((await act(u, Q_THREE, 'undo-rep')).statusCode).toBe(204);
    const back = await row(u.id, Q_THREE);
    expect(back).toMatchObject({ progressReps: 3, totalReps: 3, timesCompleted: 1 });
    expect(back!.completedAt).toBeInstanceOf(Date);

    // Undo from the target: clears completion.
    expect((await act(u, Q_THREE, 'undo-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({
      progressReps: 2,
      totalReps: 2,
      timesCompleted: 0,
      completedAt: null,
    });
    expect(await activities(u.id, Q_THREE)).toEqual([
      'quest_logged',
      'quest_logged',
      'quest_completed',
      'quest_logged',
      'quest_undo',
      'quest_undo',
    ]);
  });

  it('one-time quest: one rep completes it', async () => {
    const u = await newUser();
    await unlock(u, Q_ONE, { status: 'active' });
    expect((await act(u, Q_ONE, 'log-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_ONE)).toMatchObject({ progressReps: 1, timesCompleted: 1 });
    expect(await activities(u.id, Q_ONE)).toEqual(['quest_completed']);
  });

  it('progress 18 → 409 REP_CAP_REACHED', async () => {
    const u = await newUser();
    await unlock(u, Q_MAX, { status: 'active', progressReps: 17, totalReps: 17 });
    expect((await act(u, Q_MAX, 'log-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_MAX)).toMatchObject({ progressReps: 18, timesCompleted: 1 });
    const res = await act(u, Q_MAX, 'log-rep');
    expectError(res, 409, 'REP_CAP_REACHED');
    expect(res.json().error.message).toBe('rep cap reached');
    expect((await row(u.id, Q_MAX))!.progressReps).toBe(18);
  });

  it('undo at 0 → no-op, no activity', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active', progressReps: 0, totalReps: 5 });
    expect((await act(u, Q_THREE, 'undo-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({ progressReps: 0, totalReps: 5 });
    expect(await activities(u.id)).toEqual([]);
  });

  it('undo floors total_reps and times_completed at 0', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, {
      status: 'active',
      progressReps: 3,
      totalReps: 0,
      timesCompleted: 0,
      completedAt: new Date(),
    });
    expect((await act(u, Q_THREE, 'undo-rep')).statusCode).toBe(204);
    expect(await row(u.id, Q_THREE)).toMatchObject({
      progressReps: 2,
      totalReps: 0,
      timesCompleted: 0,
      completedAt: null,
    });
  });

  it('two concurrent log-reps on target 3 → progress 2', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    const results = await Promise.all([act(u, Q_THREE, 'log-rep'), act(u, Q_THREE, 'log-rep')]);
    expect(results.map((r) => r.statusCode)).toEqual([204, 204]);
    expect(await row(u.id, Q_THREE)).toMatchObject({ progressReps: 2, totalReps: 2 });
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_logged', 'quest_logged']);
  });
});

describe('cross-user access', () => {
  it("user B cannot act on a quest only A unlocked; A's row is unchanged", async () => {
    const a = await newUser();
    const b = await newUser();
    await unlock(a, Q_THREE, { status: 'active', progressReps: 1, totalReps: 1 });
    const before = await row(a.id, Q_THREE);

    expectError(await act(b, Q_THREE, 'log-rep'), 409, 'QUEST_NOT_ACTIVE');
    expectError(await act(b, Q_THREE, 'add'), 404, 'QUEST_NOT_UNLOCKED');
    expectError(await act(b, Q_THREE, 'pause'), 409, 'QUEST_NOT_ACTIVE');
    expectError(await act(b, Q_THREE, 'undo-rep'), 409, 'QUEST_NOT_ACTIVE');
    expectError(await act(b, Q_THREE, 'archive'), 409, 'QUEST_NOT_ARCHIVABLE');

    expect(await row(a.id, Q_THREE)).toEqual(before);
    expect(await row(b.id, Q_THREE)).toBeUndefined();
    expect(await activities(a.id)).toEqual([]);
    expect(await activities(b.id)).toEqual([]);
    expect((await get(b, '/v1/me/quests')).json()).toEqual([]);
  });
});

describe('GET /v1/me/quests', () => {
  it('active: ordered by current_added_at desc, nested shape', async () => {
    const u = await newUser();
    const unlocked = new Date('2026-04-01T00:00:00.000Z');
    await unlock(u, Q_ONE, {
      status: 'active',
      unlockedAt: unlocked,
      currentAddedAt: new Date('2026-05-01T00:00:00.000Z'),
      firstAddedAt: new Date('2026-05-01T00:00:00.000Z'),
    });
    await unlock(u, Q_THREE, {
      status: 'active',
      progressReps: 2,
      timesCompleted: 1,
      totalReps: 5,
      unlockedAt: unlocked,
      currentAddedAt: new Date('2026-06-01T00:00:00.000Z'),
    });
    await unlock(u, Q_NO_LESSON, {
      status: 'active',
      unlockedAt: unlocked,
      currentAddedAt: new Date('2026-04-15T00:00:00.000Z'),
    });
    await unlock(u, Q_MAX, { status: 'available', unlockedAt: unlocked });

    const res = await get(u, '/v1/me/quests?status=active');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([
      {
        quest_id: Q_THREE,
        status: 'active',
        progress_reps: 2,
        times_completed: 1,
        unlocked_at: '2026-04-01T00:00:00.000Z',
        current_added_at: '2026-06-01T00:00:00.000Z',
        completed_at: null,
        quest: {
          lesson_id: L,
          title: 'three',
          description: null,
          guidance: null,
          tips: null,
          quest_type: 'countable',
          target_reps: 3,
          display_order: 2,
          lesson: { name: 'Quest lesson' },
        },
      },
      {
        quest_id: Q_ONE,
        status: 'active',
        progress_reps: 0,
        times_completed: 0,
        unlocked_at: '2026-04-01T00:00:00.000Z',
        current_added_at: '2026-05-01T00:00:00.000Z',
        completed_at: null,
        quest: {
          lesson_id: L,
          title: 'one',
          description: 'd1',
          guidance: 'g1',
          tips: ['t1', 't2'],
          quest_type: 'one_time',
          target_reps: 1,
          display_order: 1,
          lesson: { name: 'Quest lesson' },
        },
      },
      {
        quest_id: Q_NO_LESSON,
        status: 'active',
        progress_reps: 0,
        times_completed: 0,
        unlocked_at: '2026-04-01T00:00:00.000Z',
        current_added_at: '2026-04-15T00:00:00.000Z',
        completed_at: null,
        quest: {
          lesson_id: null,
          title: 'orphan',
          description: null,
          guidance: null,
          tips: null,
          quest_type: 'one_time',
          target_reps: 1,
          display_order: 0,
          lesson: null,
        },
      },
    ]);
  });

  it('all: ordered by unlocked_at desc, nulls first', async () => {
    const u = await newUser();
    await unlock(u, Q_ONE, { unlockedAt: new Date('2026-01-01T00:00:00Z') });
    await unlock(u, Q_THREE, { status: 'archived', unlockedAt: new Date('2026-03-01T00:00:00Z') });
    await unlock(u, Q_MAX, { status: 'active', unlockedAt: null });
    const res = await get(u, '/v1/me/quests');
    expect(res.statusCode).toBe(200);
    expect(res.json().map((r: { quest_id: string }) => r.quest_id)).toEqual([
      Q_MAX,
      Q_THREE,
      Q_ONE,
    ]);
  });

  it('a quest unpublished after unlock disappears from both lists and quests/count', async () => {
    const u = await newUser();
    const q = randomUUID();
    await db
      .insert(quests)
      .values({ id: q, lessonId: L, title: 'soon gone', questType: 'one_time', isPublished: true });
    try {
      await unlock(u, q, { status: 'active', currentAddedAt: new Date() });
      const countBefore = (await get(u, `/v1/quests/count?lessonId=${L}`)).json().count;
      expect((await get(u, '/v1/me/quests')).json()).toHaveLength(1);
      expect((await get(u, '/v1/me/quests?status=active')).json()).toHaveLength(1);

      await db.update(quests).set({ isPublished: false }).where(eq(quests.id, q));
      expect((await get(u, '/v1/me/quests')).json()).toEqual([]);
      expect((await get(u, '/v1/me/quests?status=active')).json()).toEqual([]);
      expect((await get(u, `/v1/quests/count?lessonId=${L}`)).json().count).toBe(countBefore - 1);
    } finally {
      await db.delete(quests).where(eq(quests.id, q));
    }
  });
});

describe('idempotency key', () => {
  it('a replayed key is a no-op: one rep, one activity', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    const k = randomUUID();
    expect((await actKey(u, Q_THREE, 'log-rep', k)).statusCode).toBe(204);
    expect((await actKey(u, Q_THREE, 'log-rep', k)).statusCode).toBe(204);
    expect((await row(u.id, Q_THREE))!.progressReps).toBe(1);
    expect(await activities(u.id, Q_THREE)).toEqual(['quest_logged']);
  });

  it('different keys each apply', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    await actKey(u, Q_THREE, 'log-rep', randomUUID());
    await actKey(u, Q_THREE, 'log-rep', randomUUID());
    expect((await row(u.id, Q_THREE))!.progressReps).toBe(2);
  });

  it('concurrent replays of one key apply once', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    const k = randomUUID();
    const res = await Promise.all([1, 2, 3].map(() => actKey(u, Q_THREE, 'log-rep', k)));
    expect(res.map((r) => r.statusCode)).toEqual([204, 204, 204]);
    expect((await row(u.id, Q_THREE))!.progressReps).toBe(1);
  });

  it('a failed action does not use up its key', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE);
    const k = randomUUID();
    expectError(await actKey(u, Q_THREE, 'log-rep', k), 409, 'QUEST_NOT_ACTIVE');
    expect(await act(u, Q_THREE, 'add')).toHaveProperty('statusCode', 204);
    expect((await actKey(u, Q_THREE, 'log-rep', k)).statusCode).toBe(204);
    expect((await row(u.id, Q_THREE))!.progressReps).toBe(1);
  });

  it('keys are per user', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await unlock(a, Q_THREE, { status: 'active' });
    await unlock(b, Q_THREE, { status: 'active' });
    const k = randomUUID();
    await actKey(a, Q_THREE, 'log-rep', k);
    await actKey(b, Q_THREE, 'log-rep', k);
    expect((await row(a.id, Q_THREE))!.progressReps).toBe(1);
    expect((await row(b.id, Q_THREE))!.progressReps).toBe(1);
  });

  it('prunes the user\'s keys older than 7 days on the next keyed action', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    const old = randomUUID();
    const recent = randomUUID();
    const day = 24 * 60 * 60 * 1000;
    await db.insert(requestKeys).values([
      { userId: u.id, key: old, createdAt: new Date(Date.now() - 8 * day) },
      { userId: u.id, key: recent, createdAt: new Date(Date.now() - 6 * day) },
    ]);
    await actKey(u, Q_THREE, 'log-rep', randomUUID());
    const keys = await db
      .select({ key: requestKeys.key })
      .from(requestKeys)
      .where(eq(requestKeys.userId, u.id));
    expect(keys.map((r) => r.key)).not.toContain(old);
    expect(keys.map((r) => r.key)).toContain(recent);
  });

  it('rejects a malformed key', async () => {
    const u = await newUser();
    await unlock(u, Q_THREE, { status: 'active' });
    expect((await actKey(u, Q_THREE, 'log-rep', 'not-a-uuid')).statusCode).toBe(400);
    expect((await row(u.id, Q_THREE))!.progressReps).toBe(0);
  });

  it('allows the key header in CORS preflight', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: `/v1/me/quests/${Q_THREE}/log-rep`,
      headers: {
        origin: 'http://localhost:8081',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'idempotency-key',
      },
    });
    expect(res.headers['access-control-allow-headers']).toContain('idempotency-key');
  });
});
