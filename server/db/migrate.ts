import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { packageRoot } from './paths.js';

/** A folder of generated migrations and the table that records which of them ran. */
export type MigrationSet = { folder: string; table: string };

export const coreMigrations = (): MigrationSet => ({
  folder: join(packageRoot(), 'db', 'migrations'),
  table: '__core_migrations',
});

/**
 * Applies the core migrations, then the host app's own sets in order. Each set has its own
 * tracking table, so the two histories never conflict.
 */
export async function runMigrations(url: string, extra: MigrationSet[] = []): Promise<void> {
  const pool = new pg.Pool({ connectionString: url, max: 1 });
  try {
    for (const { folder, table } of [coreMigrations(), ...extra]) {
      await migrate(drizzle(pool), { migrationsFolder: folder, migrationsTable: table });
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }
  runMigrations(url).then(
    () => console.log('migrations applied'),
    (err: unknown) => {
      console.error(err);
      process.exit(1);
    }
  );
}
