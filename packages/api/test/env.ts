import { fileURLToPath } from 'node:url';

/** The generated course files of the example. The library has no course of its own. */
export const EXAMPLE_COURSES = fileURLToPath(
  new URL('../../../example/content/seeds', import.meta.url)
);

// Shared by globalSetup (no vitest runtime there) and the tests.
export const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? 'postgres://postgres:postgres@localhost:55433/ingrain_test';
