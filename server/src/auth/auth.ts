import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, captcha, emailOTP, oneTimeToken } from 'better-auth/plugins';
import * as schema from '../../db/schema/index.js';
import type { Config } from '../config.js';
import type { Db } from '../db/client.js';
import type { Mailer } from '../mail/types.js';
import { renderOtpEmail } from './email.js';
import { otpIntentHook, profileDatabaseHooks } from './hooks.js';

const DAY = 60 * 60 * 24;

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
    // Disabled password routes answer 404 (Better Auth itself would answer 400).
    disabledPaths: config.enablePasswordLogin ? [] : ['/sign-in/email', '/sign-up/email'],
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
    hooks: { before: otpIntentHook },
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
        async sendVerificationOTP({ email, otp }, ctx) {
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
