import { z } from 'zod';

export type Config = {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  authSecret: string;
  authUrl: string;
  trustedOrigins: string[];
  googleClientId: string;
  googleClientSecret: string;
  turnstileSecret: string;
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
  BETTER_AUTH_SECRET: z.string().default(''),
  BETTER_AUTH_URL: z.string().default('http://localhost:3000'),
  TRUSTED_ORIGINS: z.string().default(''),
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  TURNSTILE_SECRET: z.string().default(''),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(54325),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default('Ingrain <login@example.com>'),
  ENABLE_PASSWORD_LOGIN: bool(false),
  CLIENT_IP_HEADER: z.string().default(''),
  RATE_LIMIT_ENABLED: bool(true),
});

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

  return {
    nodeEnv: e.NODE_ENV,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    authSecret: e.BETTER_AUTH_SECRET,
    authUrl: e.BETTER_AUTH_URL,
    trustedOrigins: e.TRUSTED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    googleClientId: e.GOOGLE_CLIENT_ID,
    googleClientSecret: e.GOOGLE_CLIENT_SECRET,
    turnstileSecret: e.TURNSTILE_SECRET,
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
