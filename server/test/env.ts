// Constants shared by globalSetup (no vitest runtime there) and the tests.
export const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? 'postgres://postgres:postgres@localhost:55432/eql_test';

/** Captcha token the local Turnstile stub rejects; every other token passes. */
export const REJECTED_CAPTCHA = 'stub-reject';
