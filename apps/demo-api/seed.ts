import { createDb, loadConfig, runSeeds } from '@ingrain/api';

// --content: the sample course. --e2e: the state that the browser tests expect.
const args = process.argv.slice(2);
const { db, pool } = createDb(loadConfig(process.env).databaseUrl);
try {
  await runSeeds(db, { content: args.includes('--content'), e2e: args.includes('--e2e') });
  console.log('seeds applied');
} finally {
  await pool.end();
}
