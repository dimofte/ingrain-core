import { hashPassword } from 'better-auth/crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import { createDb, type Db } from '../src/db/client.js';
import { packageRoot } from './paths.js';
import { authAccount, authUser, userStreaks, users } from './schema/index.js';

export const E2E_USER_ID = '00000000-0000-0000-0000-000000000001';
const E2E_EMAIL = 'test@eql.com';
const E2E_PASSWORD = 'test';

const seedsDir = () => join(packageRoot(), 'db', 'seeds');

/** Same order as the old `sql_paths`: all hierarchies, then all lesson files, then all quest files. */
function contentFiles(): string[] {
  const root = join(seedsDir(), 'content');
  const courses = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  return [
    ...courses.map((c) => join(root, c, 'hierarchy.sql')),
    ...courses.flatMap((c) =>
      readdirSync(join(root, c, 'sql'))
        .filter((f) => f.endsWith('.sql'))
        .sort()
        .map((f) => join(root, c, 'sql', f))
    ),
    ...courses.map((c) => join(root, c, 'quests.sql')),
  ];
}

/** Each file is one simple-protocol query: it holds several statements, BEGIN/COMMIT and DO blocks. */
async function execFile(db: Db, file: string): Promise<void> {
  await db.$client.query(readFileSync(file, 'utf8'));
}

export async function seedE2eUser(db: Db): Promise<void> {
  const now = new Date();
  await db
    .insert(authUser)
    .values({ id: E2E_USER_ID, name: 'Test', email: E2E_EMAIL, emailVerified: true })
    .onConflictDoNothing();
  await db
    .insert(authAccount)
    .values({
      id: E2E_USER_ID,
      accountId: E2E_USER_ID,
      providerId: 'credential',
      userId: E2E_USER_ID,
      password: await hashPassword(E2E_PASSWORD),
      updatedAt: now,
    })
    .onConflictDoNothing();
  await db
    .insert(users)
    .values({ id: E2E_USER_ID, email: E2E_EMAIL, authProvider: 'email' })
    .onConflictDoNothing();
  const streak = {
    currentStreak: 7,
    longestStreak: 7,
    lastActivityDate: sql<string>`(CURRENT_DATE - interval '1 day')::date`,
    milestoneCelebrated: 7,
  };
  await db
    .insert(userStreaks)
    .values({ userId: E2E_USER_ID, ...streak })
    .onConflictDoUpdate({ target: userStreaks.userId, set: streak });
}

export async function runSeeds(db: Db, opts: { content: boolean; e2e: boolean }): Promise<void> {
  if (opts.e2e && process.env.NODE_ENV === 'production') {
    throw new Error('E2E seeds must not run in production');
  }
  if (opts.content) {
    for (const file of contentFiles()) await execFile(db, file);
  }
  if (opts.e2e) {
    await seedE2eUser(db);
    await execFile(db, join(seedsDir(), 'e2e', 'quests.sql'));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  const args = process.argv.slice(2);
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }
  const { db, pool } = createDb(url);
  runSeeds(db, { content: args.includes('--content'), e2e: args.includes('--e2e') }).then(
    async () => {
      await pool.end();
      console.log('seeds applied');
    },
    async (err: unknown) => {
      console.error(err);
      await pool.end();
      process.exit(1);
    }
  );
}
