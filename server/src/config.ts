import { z } from 'zod';

export type Config = {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  /** Max connections in the API's pg pool. Keep `dbPoolMax + 3` below the server's `max_connections`. */
  dbPoolMax: number;
  authSecret: string;
  authUrl: string;
  trustedOrigins: string[];
  googleClientId: string;
  googleClientSecret: string;
  turnstileSecret: string;
  /** Test-only override of the Turnstile siteverify URL (a local stub). Refused in production. */
  turnstileVerifyUrl: string | null;
  smtp: { host: string; port: number; user: string; pass: string; from: string };
  enablePasswordLogin: boolean;
  clientIpHeader: string | null;
  rateLimitEnabled: boolean;
};

const bool = (defaultValue: boolean) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? defaultValue : v === 'true'));

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  BETTER_AUTH_SECRET: z.string().default(''),
  BETTER_AUTH_URL: z.string().default('http://localhost:3000'),
  TRUSTED_ORIGINS: z.string().default(''),
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  TURNSTILE_SECRET: z.string().default(''),
  TURNSTILE_VERIFY_URL: z.string().default(''),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(54325),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default('Ingrain <login@example.com>'),
  ENABLE_PASSWORD_LOGIN: bool(false),
  CLIENT_IP_HEADER: z.string().default(''),
  RATE_LIMIT_ENABLED: bool(true),
});

/** Must be set explicitly in production: their defaults only fit local Mailpit. */
const SMTP_REQUIRED_IN_PRODUCTION = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'] as const;

/**
 * Parses env into `Config`; throws one error listing every bad var.
 * Production guards (fail fast at boot, not at first request): no password login,
 * rate limit on, secret ≥ 32 chars, `CLIENT_IP_HEADER` set, no Turnstile URL override,
 * SMTP vars set and not pointing at a local host.
 */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'env'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid server configuration: ${detail}`);
  }
  const e = parsed.data;
  const production = e.NODE_ENV === 'production';

  if (production && e.ENABLE_PASSWORD_LOGIN) {
    throw new Error('Password login must not be enabled in production');
  }
  if (production && !e.RATE_LIMIT_ENABLED) {
    throw new Error('Rate limit must not be disabled in production');
  }
  if (production && e.BETTER_AUTH_SECRET.length < 32) {
    throw new Error('BETTER_AUTH_SECRET must be at least 32 characters in production');
  }
  // Unset, Better Auth keys rate limits on the client-settable X-Forwarded-For.
  if (production && !e.CLIENT_IP_HEADER.trim()) {
    throw new Error('CLIENT_IP_HEADER is required in production (e.g. x-real-ip set by Caddy)');
  }
  if (production && e.TURNSTILE_VERIFY_URL.trim()) {
    throw new Error('TURNSTILE_VERIFY_URL must not be set in production');
  }
  // The SMTP defaults point at local Mailpit; in production they would only fail at the first OTP send.
  if (production) {
    const missing = SMTP_REQUIRED_IN_PRODUCTION.filter((k) => !env[k]?.trim());
    if (missing.length) {
      throw new Error(`${missing.join(', ')} must be set in production (Resend SMTP)`);
    }
    if (/^(localhost|127\.|::1$|\[::1\]$)/i.test(e.SMTP_HOST.trim())) {
      throw new Error('SMTP_HOST must not be a local host in production');
    }
  }

  return {
    nodeEnv: e.NODE_ENV,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    dbPoolMax: e.DB_POOL_MAX,
    authSecret: e.BETTER_AUTH_SECRET,
    authUrl: e.BETTER_AUTH_URL,
    trustedOrigins: e.TRUSTED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    googleClientId: e.GOOGLE_CLIENT_ID,
    googleClientSecret: e.GOOGLE_CLIENT_SECRET,
    turnstileSecret: e.TURNSTILE_SECRET,
    turnstileVerifyUrl: e.TURNSTILE_VERIFY_URL.trim() || null,
    smtp: {
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      user: e.SMTP_USER,
      pass: e.SMTP_PASS,
      from: e.SMTP_FROM,
    },
    enablePasswordLogin: e.ENABLE_PASSWORD_LOGIN,
    clientIpHeader: e.CLIENT_IP_HEADER.trim() ? e.CLIENT_IP_HEADER.trim().toLowerCase() : null,
    rateLimitEnabled: e.RATE_LIMIT_ENABLED,
  };
}
