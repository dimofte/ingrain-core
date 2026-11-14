import { and, eq, isNull, sql } from 'drizzle-orm';
import type { BetterAuthOptions } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { userStreaks, users } from '../../db/schema/index.js';
import type { Db } from '../db/client.js';

const DISPLAY_NAME_MAX = 80;

/** Trimmed, capped at 80 characters (code points, like SQL LEFT), empty → NULL. */
export function toDisplayName(name: string | null | undefined): string | null {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return null;
  return Array.from(trimmed).slice(0, DISPLAY_NAME_MAX).join('');
}

/**
 * Creates the `users` profile and `user_streaks` row for an auth user (port of
 * `handle_new_user`). Idempotent: both inserts are ON CONFLICT DO NOTHING.
 */
export async function ensureProfile(
  db: Db,
  user: { id: string; email: string; name?: string | null }
): Promise<void> {
  await db
    .insert(users)
    .values({ id: user.id, email: user.email, displayName: toDisplayName(user.name) })
    .onConflictDoNothing();
  await db.insert(userStreaks).values({ userId: user.id }).onConflictDoNothing();
}

const PROVIDER_BY_ACCOUNT: Record<string, string> = {
  google: 'google',
  apple: 'apple',
  credential: 'email',
};

/** Profile side effects of auth writes (ports `handle_new_user`, `update_last_login`). */
export function profileDatabaseHooks(db: Db): NonNullable<BetterAuthOptions['databaseHooks']> {
  return {
    user: {
      create: {
        after: async (user) => {
          await ensureProfile(db, user);
        },
      },
    },
    account: {
      create: {
        after: async (account) => {
          const provider = PROVIDER_BY_ACCOUNT[account.providerId];
          if (!provider) return;
          await db
            .update(users)
            .set({ authProvider: provider })
            .where(and(eq(users.id, account.userId), isNull(users.authProvider)));
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          await db
            .update(users)
            .set({
              lastLoginAt: sql`now()`,
              authProvider: sql`coalesce(${users.authProvider}, 'email')`,
            })
            .where(eq(users.id, session.userId));
        },
      },
    },
  };
}

const SEND_OTP_PATH = '/email-otp/send-verification-otp';

type AuthHookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/** Only sign-in OTPs: the other types belong to disabled flows (password reset, verify email). */
function checkOtpType(ctx: AuthHookContext): void {
  if (ctx.path !== SEND_OTP_PATH || ctx.body?.type === 'sign-in') return;
  throw new APIError('BAD_REQUEST', { code: 'INVALID_OTP_TYPE', message: 'Only sign-in OTPs' });
}

/**
 * `x-otp-intent: login` restores Supabase's `shouldCreateUser: false`: an OTP for an
 * unknown email is refused with 404 NO_ACCOUNT and no mail is sent.
 */
async function checkOtpIntent(ctx: AuthHookContext): Promise<void> {
  if (ctx.path !== SEND_OTP_PATH) return;
  const headers = ctx.headers ?? ctx.request?.headers;
  if (headers?.get('x-otp-intent') !== 'login') return;
  const email: unknown = ctx.body?.email;
  if (typeof email !== 'string') return;
  const found = await ctx.context.internalAdapter.findUserByEmail(email.toLowerCase());
  if (!found) {
    throw new APIError('NOT_FOUND', { code: 'NO_ACCOUNT', message: 'No account for this email' });
  }
}

/** Better Auth `hooks.before`: runs before every auth endpoint. */
export const authBeforeHook = createAuthMiddleware(async (ctx) => {
  checkOtpType(ctx);
  await checkOtpIntent(ctx);
});
