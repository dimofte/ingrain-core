// Shared by globalSetup (no vitest runtime there) and the tests.
export const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? 'postgres://postgres:postgres@localhost:55433/ingrain_test';
