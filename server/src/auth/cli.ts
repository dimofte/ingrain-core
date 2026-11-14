/**
 * Entry point for Better Auth schema generation only; never imported by the app.
 *
 *   npx auth@latest generate --config src/auth/cli.ts --output /tmp/auth-schema.ts
 *
 * (`@better-auth/cli` does not work with better-auth 1.7.) Compare the output with
 * `db/schema/auth.ts`; that file keeps hand edits (timestamptz `mode: 'date'`,
 * snake_case index names), so merge changes by hand, then `pnpm db:generate`.
 */
import type { Db } from '../db/client.js';
import type { Mailer } from '../mail/types.js';
import { loadConfig } from '../config.js';
import { createAuth } from './auth.js';

const config = loadConfig({
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://unused',
  BETTER_AUTH_SECRET: 'cli-only-secret-cli-only-secret-000000',
  GOOGLE_CLIENT_ID: 'cli',
  GOOGLE_CLIENT_SECRET: 'cli',
  TURNSTILE_SECRET: 'cli',
});
const mailer: Mailer = { send: async () => {} };

export const auth = createAuth({ config, db: {} as Db, mailer });
