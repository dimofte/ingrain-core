import type { FastifyInstance } from 'fastify';
import { buildApp, type AppDeps } from '../src/app.js';
import { loadConfig, type Config } from '../src/config.js';

export const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? 'postgres://postgres:postgres@localhost:55432/eql_test';

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    ...loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-00',
      BETTER_AUTH_URL: 'http://localhost:3000',
      TRUSTED_ORIGINS: 'http://localhost:8081,http://127.0.0.1:8081,eql://',
      TURNSTILE_SECRET: '1x0000000000000000000000000000000AA',
      ENABLE_PASSWORD_LOGIN: 'true',
    }),
    ...overrides,
  };
}

export async function testApp(
  overrides: Partial<Config> = {},
  deps: AppDeps = {}
): Promise<FastifyInstance> {
  return buildApp(testConfig(overrides), deps);
}
