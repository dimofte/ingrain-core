import { expect, test } from '@playwright/test';

const hasE2EAuth =
  !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL) &&
  !!(process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

/**
 * Session Persistence Tests
 *
 * These tests verify session persistence and auth guard behavior
 * with the unified auth screen.
 */
test.describe('Session Persistence', () => {
  test.describe('Authenticated', () => {
    test.use({ storageState: '.auth/storageState.json' });
    test.skip(!hasE2EAuth, 'E2E auth env vars not set');

    test('authenticated user remains logged in after page reload', async ({ page }) => {
      // Navigate to protected route
      await page.goto('/settings');
      await page.waitForLoadState('networkidle');

      // Verify we're on the protected route (not redirected to auth)
      const url = page.url();
      expect(url).toContain('/settings');

      // Reload the page
      await page.reload();
      await page.waitForLoadState('networkidle');

      // After reload, should still be on the protected route (session persisted)
      const urlAfterReload = page.url();
      expect(urlAfterReload).toContain('/settings');
    });

    test('session persists across multiple page navigations', async ({ page }) => {
      // Start on tabs
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Verify authenticated (should not see auth screen)
      await expect(page.getByRole('heading', { name: 'Welcome to eql' })).not.toBeVisible();

      // Navigate to profile
      await page.goto('/settings');
      await page.waitForLoadState('networkidle');

      // Should still be authenticated
      const url = page.url();
      expect(url).toContain('/settings');

      // Go back to main tab
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Still authenticated - should not redirect to auth
      await expect(page.getByRole('heading', { name: 'Welcome to eql' })).not.toBeVisible();
    });

    test('session persists after browser context recreation', async ({ browser }) => {
      // Create a new context with the same storageState
      const context = await browser.newContext({
        storageState: '.auth/storageState.json',
      });
      const page = await context.newPage();

      try {
        // Navigate to protected route
        await page.goto('/settings');
        await page.waitForLoadState('networkidle');

        // Should be authenticated (not redirected to auth)
        const url = page.url();
        expect(url).toContain('/settings');
      } finally {
        await context.close();
      }
    });
  });

  test('expired session redirects to auth', async ({ browser }) => {
    // Create a new context without storageState (simulates expired/no session)
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Try to access protected route
      await page.goto('/settings');
      await page.waitForLoadState('networkidle');

      // Should redirect to unified auth screen (no valid session)
      const title = page.getByRole('heading', { name: 'Welcome to eql' });
      await expect(title).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('auth guard prevents access to protected routes without session', async ({ browser }) => {
    // Create context without auth
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Try multiple protected routes
      const protectedRoutes = ['/', '/settings'];

      for (const route of protectedRoutes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');

        // Should always redirect to unified auth screen
        const title = page.getByRole('heading', { name: 'Welcome to eql' });
        await expect(title).toBeVisible();
      }
    } finally {
      await context.close();
    }
  });
});
