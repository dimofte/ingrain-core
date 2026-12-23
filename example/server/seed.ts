import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDb, loadConfig, seedContent } from '@ingrain/api';

// --content: the sample course. --e2e: the state that the browser tests expect.
const args = process.argv.slice(2);
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

if (args.includes('--e2e') && process.env.NODE_ENV === 'production') {
  throw new Error('The browser test state must not go into a production database');
}

const { db, pool } = createDb(loadConfig(process.env).databaseUrl);
try {
  if (args.includes('--content')) await seedContent(db, here('../content/seeds'));
  if (args.includes('--e2e')) await pool.query(readFileSync(here('e2e-state.sql'), 'utf8'));
  console.log('seeds applied');
} finally {
  await pool.end();
}
