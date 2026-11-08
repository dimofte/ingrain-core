import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, captcha, emailOTP, oneTimeToken } from 'better-auth/plugins';
import type { Db } from '../db/client.js';
import * as schema from '../../db/schema/index.js';

/**
 * Table-shaping options only. Task 3 adds hooks, handlers and secrets.
 * The Better Auth CLI reads this file to generate `db/schema/auth.ts`.
 */
export function createAuth(db: Db) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    user: { modelName: 'authUser' },
    session: { modelName: 'authSession' },
    account: { modelName: 'authAccount' },
    verification: { modelName: 'authVerification' },
    rateLimit: { storage: 'database', modelName: 'authRateLimit' },
    advanced: { database: { generateId: 'uuid' } },
    plugins: [
      bearer(),
      emailOTP({
        async sendVerificationOTP() {
          /* wired in Task 3 */
        },
      }),
      oneTimeToken(),
      captcha({ provider: 'cloudflare-turnstile', secretKey: 'placeholder' }),
    ],
  });
}
