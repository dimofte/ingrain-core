import { loadConfig, runMigrations } from '@ingrain/api';

await runMigrations(loadConfig(process.env).databaseUrl);
console.log('migrations applied');
