import { chromium, FullConfig } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { SETTINGS_STORAGE_KEY, SUPABASE_AUTH_STORAGE_KEY } from '../lib/storageKeys';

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
  const supabaseUrl = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const testEmail = process.env.E2E_TEST_EMAIL;
  const testPassword = process.env.E2E_TEST_PASSWORD;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      'Warning: SUPABASE_URL or SUPABASE_ANON_KEY not set. Skipping auth setup. Tests requiring auth will fail.'
    );
    return;
  }

  if (!testEmail || !testPassword) {
    console.warn(
      'Warning: E2E_TEST_EMAIL or E2E_TEST_PASSWORD not set. Skipping auth setup. Tests requiring auth will fail.'
    );
    return;
  }

  console.log('Setting up authenticated test user...');

  // Create Supabase client
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  // Sign in with test credentials
  const { data, error } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
  });

  if (error) {
    console.error('Failed to authenticate test user:', error.message);
    throw new Error(`Auth setup failed: ${error.message}`);
  }

  if (!data.session) {
    throw new Error('Auth setup failed: No session returned');
  }

  console.log('Test user authenticated successfully');

  // Create browser context and inject auth state
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  // Navigate to the app to ensure localStorage is available
  const baseURL = config.projects[0]?.use?.baseURL || 'http://localhost:8081';
  await page.goto(baseURL);

  // Inject the Supabase auth token into localStorage
  await page.evaluate(
    ({ session, storageKey }) => {
      const authData = {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
        expires_in: session.expires_in,
        token_type: session.token_type,
        user: session.user,
      };

      window.localStorage.setItem(storageKey, JSON.stringify(authData));
    },
    {
      session: data.session,
      storageKey: SUPABASE_AUTH_STORAGE_KEY,
    }
  );

  // Ensure tests that require authenticated access to tabs aren't forced into onboarding.
  await page.evaluate(
    ({ settingsKey }) => {
      const persisted = {
        state: {
          theme: 'light',
          notificationsEnabled: false,
          notificationTime: '09:00',
          hasCompletedOnboarding: true,
        },
        version: 0,
      };

      window.localStorage.setItem(settingsKey, JSON.stringify(persisted));
    },
    { settingsKey: SETTINGS_STORAGE_KEY }
  );

  // Save storage state
  const storageStatePath = path.join(__dirname, '.auth', 'storageState.json');
  const storageStateDir = path.dirname(storageStatePath);

  // Ensure .auth directory exists
  if (!fs.existsSync(storageStateDir)) {
    fs.mkdirSync(storageStateDir, { recursive: true });
  }

  await context.storageState({ path: storageStatePath });
  await browser.close();

  console.log(`Storage state saved to ${storageStatePath}`);
}

export default globalSetup;
