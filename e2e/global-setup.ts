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

  // Create browser context and inject auth state
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  // Navigate to the app to ensure localStorage is available
  const baseURL = config.projects[0]?.use?.baseURL || 'http://localhost:8081';
  await page.goto(baseURL);

  let session: any | null = null;

  if (supabaseUrl && supabaseAnonKey && testEmail && testPassword) {
    console.log('Setting up authenticated test user via Supabase...');
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    });
    if (error) {
      console.error('Failed to authenticate test user:', error.message);
      throw new Error(`Auth setup failed: ${error.message}`);
    }
    session = data.session ?? null;
  } else {
    console.warn(
      'Warning: Supabase E2E credentials not set; using a fake auth session for routing/UI tests.'
    );
    session = {
      access_token: 'e2e-access-token',
      refresh_token: 'e2e-refresh-token',
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365,
      expires_in: 60 * 60 * 24 * 365,
      token_type: 'bearer',
      user: {
        id: '00000000-0000-0000-0000-000000000000',
        email: 'e2e@example.com',
        app_metadata: { provider: 'google', providers: ['google'] },
        user_metadata: {},
      },
    };
  }

  if (!session) {
    throw new Error('Auth setup failed: no session available');
  }

  await page.evaluate(
    ({ session, storageKey }) => {
      window.localStorage.setItem(storageKey, JSON.stringify(session));
    },
    { session, storageKey: SUPABASE_AUTH_STORAGE_KEY }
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
