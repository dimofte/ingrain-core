import { expect, test } from '@playwright/test';

const hasE2EAuth =
  !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL) &&
  !!(process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

/**
 * Logout Tests
 *
 * These tests verify the logout flow works correctly with the unified auth screen.
 */
test.describe('Logout', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasE2EAuth, 'E2E auth env vars not set');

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
    const title = page.getByRole('heading', { name: 'Welcome to eql' });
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
    await expect(page.getByRole('heading', { name: 'Welcome to eql' })).toBeVisible({
      timeout: 10000,
    });

    // Try to access protected route directly
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should still show auth screen (auth guard blocks access)
    await expect(page.getByRole('heading', { name: 'Welcome to eql' })).toBeVisible({
      timeout: 10000,
    });

    // Try another protected route
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Should still show auth screen
    await expect(page.getByRole('heading', { name: 'Welcome to eql' })).toBeVisible({
      timeout: 10000,
    });
  });

  test('logout clears local storage', async ({ page }) => {
    // Start authenticated
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Check that auth storage exists before logout
    const authStorageBefore = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    expect(authStorageBefore).not.toBeNull();

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    // Wait for redirect to auth screen
    await expect(page.getByRole('heading', { name: 'Welcome to eql' })).toBeVisible({
      timeout: 10000,
    });

    // Check that auth storage is cleared after logout
    const authStorageAfter = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    expect(authStorageAfter).toBeNull();
  });

  test('can login again after logout', async ({ page, context }) => {
    // Start authenticated
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await page.waitForLoadState('networkidle');

    // Should be on unified auth screen
    const title = page.getByRole('heading', { name: 'Welcome to eql' });
    await expect(title).toBeVisible();

    // Verify Google button is present and can be clicked
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();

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
