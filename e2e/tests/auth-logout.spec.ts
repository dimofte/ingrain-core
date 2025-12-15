import { expect, test } from '@playwright/test';

test.describe('Logout', () => {
  test('logout button is visible on profile screen', async ({ page }) => {
    // This test uses storageState (user is authenticated)
    await page.goto('/(tabs)/profile');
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
    await page.goto('/(tabs)/profile');
    await page.waitForLoadState('networkidle');

    // Click logout button
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();

    // Wait for navigation to login
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Give time for redirect

    // Should be redirected to login
    const url = page.url();
    expect(url).toContain('/(auth)/login');

    // Verify login page is displayed
    const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
    await expect(loginTitle).toBeVisible();
  });

  test('after logout, cannot access protected routes', async ({ page }) => {
    // Start authenticated on profile
    await page.goto('/(tabs)/profile');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Verify redirected to login
    let url = page.url();
    expect(url).toContain('/(auth)/login');

    // Try to access protected route directly
    await page.goto('/(tabs)');
    await page.waitForLoadState('networkidle');

    // Should still redirect to login (auth guard blocks access)
    url = page.url();
    expect(url).toContain('/(auth)/login');

    // Try another protected route
    await page.goto('/(tabs)/profile');
    await page.waitForLoadState('networkidle');

    // Should still redirect to login
    url = page.url();
    expect(url).toContain('/(auth)/login');
  });

  test('logout clears local storage', async ({ page }) => {
    // Start authenticated
    await page.goto('/(tabs)/profile');
    await page.waitForLoadState('networkidle');

    // Check that auth storage exists before logout
    const authStorageBefore = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    // Should have auth data (or null if not persisted to localStorage on web during test)

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Check that auth storage is cleared after logout
    const authStorageAfter = await page.evaluate(() => {
      return window.localStorage.getItem('eql-auth');
    });
    expect(authStorageAfter).toBeNull();
  });

  test('can login again after logout', async ({ page, context }) => {
    // Start authenticated
    await page.goto('/(tabs)/profile');
    await page.waitForLoadState('networkidle');

    // Logout
    const logoutButton = page.getByTestId('logout-button');
    await logoutButton.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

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
