import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import { createDb, type Db } from '../src/db/client.js';
import { packageRoot } from './paths.js';
import { LOCAL_PROFILE_ID } from '../src/identity.js';
import { ensureProfile } from '../src/me/profile.js';
import { userStreaks } from './schema/index.js';

/** The sample course that ships with core. A host app passes its own folder. */
export const sampleContentDir = () => join(packageRoot(), 'db', 'seeds', 'content');

/** Same order as the old `sql_paths`: all hierarchies, then all lesson files, then all quest files. */
function contentFiles(root: string): string[] {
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

/** Gives the local profile a running streak, which the E2E specs expect. */
export async function seedE2eProfile(db: Db): Promise<void> {
  await ensureProfile(db, LOCAL_PROFILE_ID);
  const streak = {
    currentStreak: 7,
    longestStreak: 7,
    lastActivityDate: sql<string>`(CURRENT_DATE - interval '1 day')::date`,
    milestoneCelebrated: 7,
  };
  await db
    .insert(userStreaks)
    .values({ userId: LOCAL_PROFILE_ID, ...streak })
    .onConflictDoUpdate({ target: userStreaks.userId, set: streak });
}

export type SeedOptions = {
  content: boolean;
  e2e: boolean;
  /** Folder with one generated sub-folder per course. Default: the sample course. */
  contentDir?: string;
};

export async function runSeeds(db: Db, opts: SeedOptions): Promise<void> {
  if (opts.e2e && process.env.NODE_ENV === 'production') {
    throw new Error('E2E seeds must not run in production');
  }
  if (opts.content) {
    for (const file of contentFiles(opts.contentDir ?? sampleContentDir())) await execFile(db, file);
  }
  if (opts.e2e) {
    await seedE2eProfile(db);
    await execFile(db, join(packageRoot(), 'db', 'seeds', 'e2e', 'quests.sql'));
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
