import { FullConfig } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { SETTINGS_STORAGE_KEY, SUPABASE_AUTH_STORAGE_KEY } from '../src/lib/storageKeys';
import * as dotenv from 'dotenv';

/**
 * Global setup for Playwright tests.
 *
 * This script runs before all tests and creates a storageState file
 * that contains an authenticated session. This allows tests to skip
 * the login flow and start in an authenticated state.
 *
 * CI-friendly: Uses real Supabase auth (no app code bypass).
 */
async function globalSetup(config: FullConfig) {
  const hasSupabaseUrl = !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL);
  const hasSupabaseAnonKey = !!(
    process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  );
  const hasE2EAuthCreds = !!(process.env.E2E_TEST_EMAIL && process.env.E2E_TEST_PASSWORD);

  // Playwright doesn't automatically load Expo's `.env` files. Load them only in local runs
  // (CI already provides env vars) and only when we actually need them.
  if (!process.env.CI && (!hasSupabaseUrl || !hasSupabaseAnonKey || !hasE2EAuthCreds)) {
    const projectRoot = path.resolve(__dirname, '..');
    // Load .env first, then .env.local (which takes precedence)
    dotenv.config({ path: path.join(projectRoot, '.env'), override: false });
    dotenv.config({ path: path.join(projectRoot, '.env.local'), override: false });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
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

  const writeStorageState = (authValue: string | null) => {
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

    if (authValue) {
      localStorage.push({ name: SUPABASE_AUTH_STORAGE_KEY, value: authValue });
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

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      'Warning: SUPABASE_URL or SUPABASE_ANON_KEY not set. Skipping auth setup. Tests requiring auth will fail.'
    );
    writeStorageState(null);
    return;
  }

  if (!testEmail || !testPassword) {
    console.warn(
      'Warning: E2E_TEST_EMAIL or E2E_TEST_PASSWORD not set. Skipping auth setup. Tests requiring auth will fail.'
    );
    writeStorageState(null);
    return;
  }

  console.log('Setting up authenticated test user...');

  // Create Supabase client
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  // Sign in with test credentials
  // Captcha is enabled project-wide, so GoTrue rejects tokenless sign-ins. This runs outside
  // a browser and cannot render a widget; local and CI point GoTrue at Turnstile's
  // always-passing test secret, which validates any token.
  //
  // ⚠️ This line breaks the day CI runs against a project with a REAL Turnstile secret:
  // 'e2e-bypass' fails siteverify and no storageState is written, failing every authed spec.
  // Options and the recommended fix: docs/specs/plans/2026-08-06-TODO-e2e-captcha-ci-fix.md
  const { data, error } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
    options: { captchaToken: 'e2e-bypass' },
  });

  if (error) {
    console.error('Failed to authenticate test user:', error.message);
    throw new Error(`Auth setup failed: ${error.message}`);
  }

  if (!data.session) {
    throw new Error('Auth setup failed: No session returned');
  }

  console.log('Test user authenticated successfully');

  const authData = {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
    expires_in: data.session.expires_in,
    token_type: data.session.token_type,
    user: data.session.user,
  };

  writeStorageState(JSON.stringify(authData));

  console.log(`Storage state saved to ${storageStatePath}`);
}

export default globalSetup;
