import { expect, test } from '@playwright/test';

const hasE2EAuth =
  !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL) &&
  !!(process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

test.describe('Session Persistence', () => {
  test.describe('Authenticated', () => {
    test.use({ storageState: '.auth/storageState.json' });
    test.skip(!hasE2EAuth, 'E2E auth env vars not set');

    test('authenticated user remains logged in after page reload', async ({ page }) => {
      // Navigate to protected route
      await page.goto('/profile');
      await page.waitForLoadState('networkidle');

      // Verify we're on the protected route (not redirected to login)
      const url = page.url();
      expect(url).toContain('/profile');
      expect(url).not.toContain('/login');

      // Reload the page
      await page.reload();
      await page.waitForLoadState('networkidle');

      // After reload, should still be on the protected route (session persisted)
      const urlAfterReload = page.url();
      expect(urlAfterReload).toContain('/profile');
      expect(urlAfterReload).not.toContain('/login');
    });

    test('session persists across multiple page navigations', async ({ page }) => {
      // Start on tabs
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Verify authenticated
      let url = page.url();
      expect(url).not.toContain('/login');

      // Navigate to another tab (if profile exists)
      // Note: Adjust based on actual tab routes in the app
      await page.goto('/profile');
      await page.waitForLoadState('networkidle');

      // Should still be authenticated
      url = page.url();
      expect(url).not.toContain('/login');

      // Go back to main tab
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Still authenticated
      url = page.url();
      expect(url).not.toContain('/login');
    });

    test('session persists after browser context recreation', async ({ browser }) => {
      // Create a new context with the same storageState
      const context = await browser.newContext({
        storageState: '.auth/storageState.json',
      });
      const page = await context.newPage();

      try {
        // Navigate to protected route
        await page.goto('/profile');
        await page.waitForLoadState('networkidle');

        // Should be authenticated (not redirected to login)
        const url = page.url();
        expect(url).toContain('/profile');
        expect(url).not.toContain('/login');
      } finally {
        await context.close();
      }
    });
  });

  test('expired session redirects to login', async ({ browser }) => {
    // Create a new context without storageState (simulates expired/no session)
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Try to access protected route
      await page.goto('/profile');
      await page.waitForLoadState('networkidle');

      // Should redirect to login (no valid session)
      const url = page.url();
      expect(url).toContain('/login');

      // Verify login page is displayed
      const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
      await expect(loginTitle).toBeVisible();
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
      const protectedRoutes = ['/', '/profile'];

      for (const route of protectedRoutes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');

        // Should always redirect to login
        const url = page.url();
        expect(url).toContain('/login');
      }
    } finally {
      await context.close();
    }
  });
});
