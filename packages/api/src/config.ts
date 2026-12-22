import { z } from 'zod';

export type Config = {
  nodeEnv: string;
  /** Address the API listens on. The default accepts connections from this computer only. */
  host: string;
  port: number;
  databaseUrl: string;
  /** Max connections in the API's pg pool. Keep `dbPoolMax + 3` below the server's `max_connections`. */
  dbPoolMax: number;
  /** Browser origins that may call the API. */
  trustedOrigins: string[];
};

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  TRUSTED_ORIGINS: z.string().default('http://localhost:8081,http://127.0.0.1:8081'),
});

/** Parses env into `Config`; throws one error listing every bad var. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'env'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid server configuration: ${detail}`);
  }
  const e = parsed.data;

  return {
    nodeEnv: e.NODE_ENV,
    host: e.HOST.trim() || '127.0.0.1',
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    dbPoolMax: e.DB_POOL_MAX,
    trustedOrigins: e.TRUSTED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
