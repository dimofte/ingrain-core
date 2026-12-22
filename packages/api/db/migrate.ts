import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { join } from 'node:path';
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
