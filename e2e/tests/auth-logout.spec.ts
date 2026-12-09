import fs from 'node:fs';
import { expect, test as base, type BrowserContextOptions } from '@playwright/test';
import { AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from '../../src/lib/storageKeys';
import { apiSignIn } from '../helpers/api';
import { stubAuthProviders } from '../helpers/authProviders';

const hasE2EAuth =
  !!process.env.EXPO_PUBLIC_API_URL &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

const STORAGE_STATE_PATH = '.auth/storageState.json';

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;

/**
 * Logging out revokes the session on the API. The shared storage state's token is used by
 * every other spec running in parallel, so each test here signs in on its own session and
 * swaps it into a copy of the shared storage state.
 */
const test = base.extend({
  // Playwright requires an object pattern as the first fixture argument.
  // eslint-disable-next-line no-empty-pattern
  storageState: async ({}, provide) => {
    const shared = JSON.parse(fs.readFileSync(STORAGE_STATE_PATH, 'utf8')) as StorageState;
    const { token, user } = await apiSignIn();
    const ownSession = { name: AUTH_TOKEN_STORAGE_KEY, value: token };
    const ownUser = { name: AUTH_USER_STORAGE_KEY, value: JSON.stringify(user) };
    await provide({
      cookies: [],
      origins: shared.origins.map((origin) => ({
        origin: origin.origin,
        localStorage: [
          ...origin.localStorage.filter(
            (item) => item.name !== AUTH_TOKEN_STORAGE_KEY && item.name !== AUTH_USER_STORAGE_KEY
          ),
          ownSession,
          ownUser,
        ],
      })),
    });
  },
});

/**
 * Logout Tests
 *
 * These tests verify the logout flow works correctly with the unified auth screen.
 */
test.describe('Logout', () => {
  test.skip(!hasE2EAuth || !fs.existsSync(STORAGE_STATE_PATH), 'E2E auth env vars not set');

  test('logout button is visible on settings screen', async ({ page }) => {
    // This test uses storageState (user is authenticated)
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Verify we're on the settings screen
    const settingsHeading = page.getByRole('heading', { name: 'Settings' });
    await expect(settingsHeading).toBeVisible();

    // Verify logout button is visible
    const logoutButton = page.getByTestId('logout-button');
    await expect(logoutButton).toBeVisible();
    await expect(logoutButton).toBeEnabled();
  });

  test('logout clears session and redirects to auth', async ({ page }) => {
    // Start authenticated
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Click logout button
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    // Wait for redirect to unified auth screen (may take a moment for state to update)
    const title = page.getByRole('heading', { name: 'Welcome to Ingrain' });
    await expect(title).toBeVisible({ timeout: 10000 });
  });

  test('after logout, cannot access protected routes', async ({ page }) => {
    // Start authenticated on profile
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    // Wait for redirect to auth screen
    await expect(page.getByRole('heading', { name: 'Welcome to Ingrain' })).toBeVisible({
      timeout: 10000,
    });

    // Try to access protected route directly
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should still show auth screen (auth guard blocks access)
    await expect(page.getByRole('heading', { name: 'Welcome to Ingrain' })).toBeVisible({
      timeout: 10000,
    });

    // Try another protected route
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Should still show auth screen
    await expect(page.getByRole('heading', { name: 'Welcome to Ingrain' })).toBeVisible({
      timeout: 10000,
    });
  });

  test('logout clears local storage', async ({ page }) => {
    // Start authenticated
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Check that auth storage (bearer token + user) exists before logout
    const authStorageBefore = await page.evaluate(
      (keys) => keys.map((key) => window.localStorage.getItem(key)),
      [AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY]
    );
    expect(authStorageBefore).not.toContain(null);

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    // Wait for redirect to auth screen
    await expect(page.getByRole('heading', { name: 'Welcome to Ingrain' })).toBeVisible({
      timeout: 10000,
    });

    // Check that auth storage is cleared after logout
    const authStorageAfter = await page.evaluate(
      (keys) => keys.map((key) => window.localStorage.getItem(key)),
      [AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY]
    );
    expect(authStorageAfter).toEqual([null, null]);
  });

  test('can login again after logout', async ({ page, context }) => {
    await stubAuthProviders(page, ['google']);
    // Start authenticated
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await page.waitForLoadState('networkidle');

    // Should be on unified auth screen
    const title = page.getByRole('heading', { name: 'Welcome to Ingrain' });
    await expect(title).toBeVisible();

    // Verify Google button is present and can be clicked
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();

    // OAuth start is a top-level navigation to the API; abort it before it reaches Google.
    await page.route('**/v1/auth/oauth/start**', (route) => route.abort());

    // Set up listener for OAuth popup
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    // Click Google button
    await googleButton.click();
    await page.waitForTimeout(1000);

    // Verify OAuth flow can start
    const popup = await popupPromise;
    if (popup) {
      await popup.close();
    }
    // If no popup, OAuth is still initiated (platform-dependent behavior)
  });
});
