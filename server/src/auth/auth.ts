import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, captcha, emailOTP, oneTimeToken } from 'better-auth/plugins';
import * as schema from '../../db/schema/index.js';
import type { Config } from '../config.js';
import type { Db } from '../db/client.js';
import type { Mailer } from '../mail/types.js';
import { renderOtpEmail } from './email.js';
import { authBeforeHook, profileDatabaseHooks } from './hooks.js';

const DAY = 60 * 60 * 24;

/**
 * Better Auth routes the app does not call over HTTP. They answer 404, so they can
 * neither send mail (password reset, email change) nor change account data.
 * `/sign-in/social` and `/one-time-token/generate` stay usable in-process
 * (`auth.api.*` from the OAuth routes); `disabledPaths` only applies to HTTP requests.
 * `/reset-password/:token` has a path parameter, so `authRoutes` blocks it instead.
 * test/auth.test.ts asserts the exact set of routes that stays exposed.
 */
export const UNUSED_AUTH_PATHS = [
  // Email + password (sign-in itself is toggled by ENABLE_PASSWORD_LOGIN).
  '/sign-up/email',
  '/reset-password',
  '/verify-password',
  '/change-password',
  '/request-password-reset',
  // Email verification links and email change.
  '/verify-email',
  '/send-verification-email',
  '/change-email',
  // Account and session management.
  '/update-user',
  '/delete-user',
  '/delete-user/callback',
  '/update-session',
  '/list-sessions',
  '/revoke-session',
  '/revoke-sessions',
  '/revoke-other-sessions',
  // Linked accounts and provider tokens.
  '/sign-in/social',
  '/link-social',
  '/unlink-account',
  '/list-accounts',
  '/refresh-token',
  '/get-access-token',
  '/account-info',
  // Email OTP: only send-verification-otp (type sign-in) and sign-in/email-otp are used.
  '/email-otp/check-verification-otp',
  '/email-otp/verify-email',
  '/email-otp/request-password-reset',
  '/forget-password/email-otp',
  '/email-otp/reset-password',
  '/email-otp/request-email-change',
  '/email-otp/change-email',
  // Minted only in-process by GET /v1/auth/oauth/complete.
  '/one-time-token/generate',
];

/** Minimal logger shape (pino's `FastifyBaseLogger` fits). */
export type AuthLogger = Record<
  'debug' | 'info' | 'warn' | 'error',
  (obj: object, msg: string) => void
>;

export type AuthDeps = { config: Config; db: Db; mailer: Mailer; logger?: AuthLogger };

export function createAuth({ config, db, mailer, logger }: AuthDeps) {
  const google =
    config.googleClientId && config.googleClientSecret
      ? { clientId: config.googleClientId, clientSecret: config.googleClientSecret }
      : undefined;

  return betterAuth({
    appName: 'Ingrain',
    baseURL: config.authUrl,
    secret: config.authSecret,
    trustedOrigins: config.trustedOrigins,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    user: { modelName: 'authUser' },
    session: { modelName: 'authSession', expiresIn: 60 * DAY, updateAge: DAY },
    account: {
      modelName: 'authAccount',
      accountLinking: { trustedProviders: ['google'] },
    },
    verification: { modelName: 'authVerification' },
    // Local/CI agents only; loadConfig refuses it in production. Sign-up stays OTP-only.
    emailAndPassword: { enabled: config.enablePasswordLogin, disableSignUp: true },
    // Disabled routes answer 404 (a disabled password sign-in would otherwise answer 400).
    disabledPaths: config.enablePasswordLogin
      ? UNUSED_AUTH_PATHS
      : [...UNUSED_AUTH_PATHS, '/sign-in/email'],
    socialProviders: google ? { google } : {},
    rateLimit: {
      enabled: config.rateLimitEnabled,
      storage: 'database',
      modelName: 'authRateLimit',
      customRules: {
        '/email-otp/send-verification-otp': { window: 60, max: 3 },
        '/sign-in/email-otp': { window: 60, max: 10 },
      },
    },
    advanced: {
      database: { generateId: 'uuid' },
      ipAddress: {
        ipAddressHeaders: config.clientIpHeader ? [config.clientIpHeader] : undefined,
      },
    },
    hooks: { before: authBeforeHook },
    databaseHooks: profileDatabaseHooks(db),
    logger: logger
      ? {
          log: (level, message, ...args) =>
            logger[level](args.length ? { args } : {}, `[auth] ${message}`),
        }
      : { disabled: true },
    plugins: [
      bearer(),
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 3,
        async sendVerificationOTP({ email, otp, type }, ctx) {
          // The mail only covers sign-in; authBeforeHook already answers 400 for other types.
          if (type !== 'sign-in') throw new Error(`refusing to send a "${type}" OTP`);
          const intent = ctx?.headers?.get('x-otp-intent') === 'register' ? 'register' : 'login';
          const { subject, html, text } = renderOtpEmail(otp, intent);
          await mailer.send(email, subject, html, text);
        },
      }),
      // Mint only server-side (GET /v1/auth/oauth/complete); clients only verify.
      oneTimeToken({ expiresIn: 3, disableClientRequest: true }),
      captcha({
        provider: 'cloudflare-turnstile',
        secretKey: config.turnstileSecret,
        // Tests point this at a local always-pass stub so they run offline.
        ...(config.turnstileVerifyUrl ? { siteVerifyURLOverride: config.turnstileVerifyUrl } : {}),
        endpoints: ['/email-otp/send-verification-otp', '/sign-in/email'],
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
