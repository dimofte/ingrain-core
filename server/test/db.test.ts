import { readdirSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../db/migrate.js';
import { packageRoot } from '../db/paths.js';
import { runSeeds } from '../db/seed.js';
import { LOCAL_PROFILE_ID } from '../src/identity.js';
import { createDb, type Db } from '../src/db/client.js';
import { ensureDatabase } from './globalSetup.js';
import { resetDb, TEST_DATABASE_URL } from './helpers.js';

const dbName = `ingrain_dbtest_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
const url = (() => {
  const u = new URL(TEST_DATABASE_URL);
  u.pathname = `/${dbName}`;
  return u.toString();
})();

let db: Db;
let pool: pg.Pool;

const count = async (table: string) =>
  Number((await pool.query(`SELECT count(*) AS n FROM ${table}`)).rows[0].n);

beforeAll(async () => {
  await ensureDatabase(url);
  await runMigrations(url);
  ({ db, pool } = createDb(url));
}, 60_000);

afterAll(async () => {
  await pool.end();
  const admin = new URL(url);
  admin.pathname = '/postgres';
  const c = new pg.Client({ connectionString: admin.toString() });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await c.end();
});

describe('schema', () => {
  it('has exactly the 14 core tables', async () => {
    const r = await pool.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name NOT LIKE '\\_\\_%'`
    );
    const names = r.rows.map((x) => x.table_name as string).filter((n) => !n.startsWith('__'));
    expect(names.sort()).toEqual(
      [
        'users', 'courses', 'sections', 'topics', 'lessons', 'screens', 'quests', 'user_streaks',
        'user_lesson_progress', 'user_course_progress', 'user_exercise_mistakes', 'user_quests',
        'user_activities', 'request_keys',
      ].sort()
    );
  });

  it('has no column for personal data', async () => {
    const r = await pool.query(
      `SELECT table_name || '.' || column_name AS col FROM information_schema.columns
       WHERE table_schema = 'public'
         AND column_name ~ '(email|phone|password|display_name|first_name|last_name|auth_|address|user_agent|_ip$|^ip_|birth|comment)'`
    );
    expect(r.rows).toEqual([]);
  });

  it('tracks core and host migrations in separate tables', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'host-migrations-'));
    try {
      await mkdir(join(folder, 'meta'));
      await writeFile(join(folder, '0000_host.sql'), 'CREATE TABLE host_table (id int);');
      await writeFile(
        join(folder, 'meta', '_journal.json'),
        JSON.stringify({
          version: '7',
          dialect: 'postgresql',
          // Older than the core baseline: a shared tracking table would skip it.
          entries: [{ idx: 0, version: '7', when: 1, tag: '0000_host', breakpoints: true }],
        })
      );
      const host = { folder, table: '__host_migrations' };
      await runMigrations(url, [host]);
      await runMigrations(url, [host]);
      expect(await count('host_table')).toBe(0);
      expect(await count('drizzle.__host_migrations')).toBe(1);
      expect(await count('drizzle.__core_migrations')).toBe(1);
    } finally {
      await pool.query('DROP TABLE IF EXISTS host_table');
      await rm(folder, { recursive: true });
    }
  });

  it('has no triggers, functions or policies in public', async () => {
    expect((await pool.query(`SELECT 1 FROM pg_trigger WHERE NOT tgisinternal`)).rowCount).toBe(0);
    expect(
      (
        await pool.query(
          `SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'`
        )
      ).rowCount
    ).toBe(0);
    expect((await pool.query(`SELECT 1 FROM pg_policies`)).rowCount).toBe(0);
  });

  it('has the partial indexes', async () => {
    const r = await pool.query(`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'`);
    const defs = Object.fromEntries(r.rows.map((x) => [x.indexname as string, x.indexdef as string]));
    expect(defs.idx_user_quests_active).toMatch(/WHERE/);
    expect(defs.idx_mistakes_cross_lesson_review).toMatch(/WHERE/);
  });
});

describe('seeds', () => {
  it('seeds content idempotently', async () => {
    await runSeeds(db, { content: true, e2e: false });
    const first = [await count('courses'), await count('lessons'), await count('screens'), await count('quests')];
    await runSeeds(db, { content: true, e2e: false });
    const second = [await count('courses'), await count('lessons'), await count('screens'), await count('quests')];
    expect(second).toEqual(first);
    const dir = join(packageRoot(), 'db', 'seeds', 'content');
    const files = readdirSync(dir)
      .filter((d) => !d.startsWith('.'))
      .flatMap((c) => readdirSync(join(dir, c, 'sql')).filter((f) => f.endsWith('.sql')));
    expect(first[1]).toBe(files.length);
  }, 120_000);

  it('seeds the local profile and quests', async () => {
    await runSeeds(db, { content: true, e2e: true });
    expect((await pool.query(`SELECT 1 FROM user_streaks WHERE user_id = $1`, [LOCAL_PROFILE_ID])).rowCount).toBe(1);
    expect(
      (await pool.query(`SELECT 1 FROM quests WHERE id IN ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222')`)).rowCount
    ).toBe(2);
  }, 120_000);

  it('refuses e2e seeds in production', async () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(runSeeds(db, { content: false, e2e: true })).rejects.toThrow();
    } finally {
      process.env.NODE_ENV = prev;
    }
  });

  it('resetDb empties user tables, keeps content', async () => {
    const lessons = await count('lessons');
    await resetDb(url);
    expect(await count('users')).toBe(0);
    expect(await count('lessons')).toBe(lessons);
  });
});

describe('timestamps', () => {
  it('serialises timestamptz as ISO and date as YYYY-MM-DD', async () => {
    const { users, userStreaks } = await import('../db/schema/index.js');
    await db.insert(users).values({ id: LOCAL_PROFILE_ID });
    await db.insert(userStreaks).values({ userId: LOCAL_PROFILE_ID, lastActivityDate: '2026-11-08' });
    const [u] = await db.select().from(users);
    const [s] = await db.select().from(userStreaks);
    expect(JSON.parse(JSON.stringify(u)).createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    expect(s?.lastActivityDate).toBe('2026-11-08');
  });
});
