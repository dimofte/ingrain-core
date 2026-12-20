import { FullConfig } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from '../src/lib/storageKeys';
import * as dotenv from 'dotenv';
import { apiSignIn, apiUrl } from './helpers/api';

/**
 * Global setup for Playwright tests.
 *
 * This script runs before all tests and creates a storageState file
 * that contains an authenticated session. This allows tests to skip
 * the login flow and start in an authenticated state.
 *
 * CI-friendly: signs in for real against the API (no app code bypass) and stores the bearer
 * token + user exactly where the app's auth storage keeps them.
 */
async function globalSetup(config: FullConfig) {
  // Playwright doesn't automatically load Expo's `.env` files. Load them only in local runs
  // (CI already provides env vars) and only when we actually need them.
  if (
    !process.env.CI &&
    (!process.env.EXPO_PUBLIC_API_URL ||
      !process.env.E2E_TEST_EMAIL ||
      !process.env.E2E_TEST_PASSWORD)
  ) {
    const projectRoot = path.resolve(__dirname, '..');
    // Load .env first, then .env.local (which takes precedence)
    dotenv.config({ path: path.join(projectRoot, '.env'), override: false, quiet: true });
    dotenv.config({ path: path.join(projectRoot, '.env.local'), override: false, quiet: true });
  }

  const testEmail = process.env.E2E_TEST_EMAIL;
  const testPassword = process.env.E2E_TEST_PASSWORD;

  const baseURL =
    (config.projects[0]?.use?.baseURL as string | undefined) || 'http://localhost:8081';
  const origin = new URL(baseURL).origin;

  const storageStatePath = path.resolve(__dirname, '..', '.auth', 'storageState.json');
  const storageStateDir = path.dirname(storageStatePath);

  if (!fs.existsSync(storageStateDir)) {
    fs.mkdirSync(storageStateDir, { recursive: true });
  }

  const writeStorageState = (auth: { token: string; user: string } | null) => {
    const localStorage: { name: string; value: string }[] = [
      {
        name: SETTINGS_STORAGE_KEY,
        value: JSON.stringify({
          state: {
            theme: 'light',
            notificationsEnabled: false,
            notificationTime: '09:00',
            hasCompletedOnboarding: true,
          },
          version: 0,
        }),
      },
    ];

    if (auth) {
      localStorage.push({ name: AUTH_TOKEN_STORAGE_KEY, value: auth.token });
      localStorage.push({ name: AUTH_USER_STORAGE_KEY, value: auth.user });
    }

    fs.writeFileSync(
      storageStatePath,
      JSON.stringify(
        {
          cookies: [],
          origins: [{ origin, localStorage }],
        },
        null,
        2
      )
    );
  };

  if (!testEmail || !testPassword) {
    console.warn(
      'Warning: E2E_TEST_EMAIL or E2E_TEST_PASSWORD not set. Skipping auth setup. Tests requiring auth will fail.'
    );
    writeStorageState(null);
    return;
  }

  const healthy = await fetch(`${apiUrl()}/health`).then(
    (response) => response.ok,
    () => false
  );
  if (!healthy) {
    console.warn(
      `Warning: API not reachable at ${apiUrl()}. Skipping auth setup. Tests requiring auth will fail.`
    );
    writeStorageState(null);
    return;
  }

  console.log('Setting up authenticated test user...');

  // Captcha is enabled on sign-in and this runs outside a browser, so it cannot render a
  // widget. Local and CI APIs run with Turnstile's always-passing test secret
  // (`TURNSTILE_SECRET` in the API env), which accepts the 'dev-bypass' token apiSignIn sends.
  //
  // ⚠️ This breaks the day E2E runs against an API with a REAL Turnstile secret: the token
  // fails siteverify and no storageState is written, failing every authed spec.
  // Background: docs/specs/plans/2026-08-06-TODO-e2e-captcha-ci-fix.md (written for GoTrue;
  // the same trade-off now applies to the API's captcha plugin).
  let session;
  try {
    session = await apiSignIn(testEmail, testPassword);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Failed to authenticate test user:', message);
    throw new Error(`Auth setup failed: ${message}`);
  }

  console.log('Test user authenticated successfully');

  writeStorageState({ token: session.token, user: JSON.stringify(session.user) });

  console.log(`Storage state saved to ${storageStatePath}`);
}

export default globalSetup;
