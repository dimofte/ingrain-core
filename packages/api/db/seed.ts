import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from '../src/db/client.js';

/** All hierarchies first, then all lesson files, then all quest files. */
function contentFiles(root: string): string[] {
  const courses = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  if (courses.length === 0) throw new Error(`No course folder in ${root}`);
  return [
    ...courses.map((c) => join(root, c, 'hierarchy.sql')),
    ...courses.flatMap((c) =>
      readdirSync(join(root, c, 'sql'))
        .filter((f) => f.endsWith('.sql'))
        .sort()
        .map((f) => join(root, c, 'sql', f))
    ),
    ...courses.map((c) => join(root, c, 'quests.sql')).filter((f) => existsSync(f)),
  ];
}

/**
 * Loads courses into the database. `contentDir` has one sub-folder per course, as the
 * `content-seeding` skill writes them. Safe to repeat.
 */
export async function seedContent(db: Db, contentDir: string): Promise<void> {
  // Each file is one simple-protocol query: it holds several statements, BEGIN/COMMIT and DO blocks.
  for (const file of contentFiles(contentDir)) await db.$client.query(readFileSync(file, 'utf8'));
}
