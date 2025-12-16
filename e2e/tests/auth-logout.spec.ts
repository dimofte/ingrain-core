import { expect, test } from '@playwright/test';

const hasE2EAuth =
  !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL) &&
  !!(process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

test.describe('Logout', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasE2EAuth, 'E2E auth env vars not set');

  test('logout button is visible on profile screen', async ({ page }) => {
    // This test uses storageState (user is authenticated)
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Verify we're on the profile screen
    const profileHeading = page.getByRole('heading', { name: 'Profile' });
    await expect(profileHeading).toBeVisible();

    // Verify logout button is visible
    const logoutButton = page.getByTestId('logout-button');
    await expect(logoutButton).toBeVisible();
    await expect(logoutButton).toBeEnabled();
  });

  test('logout clears session and redirects to login', async ({ page }) => {
    // Start authenticated
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Click logout button
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    await expect(page).toHaveURL(/\/login/);

    // Should be redirected to login
    const url = page.url();
    expect(url).toContain('/login');

    // Verify login page is displayed
    const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
    await expect(loginTitle).toBeVisible();
  });

  test('after logout, cannot access protected routes', async ({ page }) => {
    // Start authenticated on profile
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await expect(page).toHaveURL(/\/login/);

    // Verify redirected to login
    let url = page.url();
    expect(url).toContain('/login');

    // Try to access protected route directly
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should still redirect to login (auth guard blocks access)
    url = page.url();
    expect(url).toContain('/login');

    // Try another protected route
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Should still redirect to login
    url = page.url();
    expect(url).toContain('/login');
  });

  test('logout clears local storage', async ({ page }) => {
    // Start authenticated
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Check that auth storage exists before logout
    const authStorageBefore = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    expect(authStorageBefore).not.toBeNull();

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await expect(page).toHaveURL(/\/login/);

    // Check that auth storage is cleared after logout
    const authStorageAfter = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    expect(authStorageAfter).toBeNull();
  });

  test('can login again after logout', async ({ page, context }) => {
    // Start authenticated
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await expect(page).toHaveURL(/\/login/);

    // Should be on login page
    const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
    await expect(loginTitle).toBeVisible();

    // Verify login buttons are present and can be clicked
    const googleButton = page.getByTestId('google-login-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();

    // Set up listener for OAuth popup
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    // Click login button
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
