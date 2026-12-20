import { expect, test } from '@playwright/test';
import { stubAuthProviders } from '../helpers/authProviders';

const hasE2EAuth =
  !!process.env.EXPO_PUBLIC_API_URL &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

/**
 * Auth Login Tests
 *
 * These tests verify the unified authentication flow works correctly.
 * The app uses a single auth screen (no separate login/signup) with OAuth-only authentication.
 */
test.describe('Auth Flow', () => {
  test('displays unified auth screen with Google button', async ({ page }) => {
    await stubAuthProviders(page, ['google']);
    // Navigate to root (unified auth screen)
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify unified auth title
    const title = page.getByRole('heading', { name: 'Welcome to Ingrain' });
    await expect(title).toBeVisible();

    // Verify Google auth button is present
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();
  });

  test('Google button initiates OAuth flow', async ({ page, context }) => {
    test.skip(
      !process.env.EXPO_PUBLIC_API_URL,
      'API URL not set; cannot assert OAuth start request'
    );

    // Set up listener for new pages (OAuth popup/redirect)
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    await stubAuthProviders(page, ['google']);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();

    // OAuth start is a top-level navigation to the API; abort it before it reaches Google.
    await page.route('**/v1/auth/oauth/start**', async (route) => {
      await route.abort();
    });

    const authRequestPromise = page.waitForRequest((req) =>
      req.url().includes('/v1/auth/oauth/start')
    );

    // Click Google button
    await googleButton.click();

    const authRequest = await authRequestPromise;
    const url = new URL(authRequest.url());
    expect(url.pathname).toContain('/v1/auth/oauth/start');
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect')).toContain('/auth/callback');

    // Wait a moment for OAuth to initiate
    await page.waitForTimeout(1000);

    // Check if a popup was opened or if URL changed
    const popup = await popupPromise;

    if (popup) {
      // If a popup opened, verify it's attempting to go to an OAuth URL
      const popupUrl = popup.url();
      expect(popupUrl).toMatch(/oauth|google/i);
      await popup.close();
    }
  });
});

test.describe('Auth Guard', () => {
  test.describe('Authenticated', () => {
    test.use({ storageState: '.auth/storageState.json' });
    test.skip(!hasE2EAuth, 'E2E auth env vars not set');

    test('authenticated user can access protected routes', async ({ page }) => {
      // This test uses the storageState from global-setup, so user is already authenticated
      await page.goto('/settings');
      await page.waitForLoadState('networkidle');

      // Should not redirect to auth (would redirect if not authenticated)
      const url = page.url();
      expect(url).toContain('/settings');
    });
  });

  test.describe('Unauthenticated', () => {
    test.use({ storageState: undefined });

    test('unauthenticated user redirects to auth', async ({ browser }) => {
      // Create a new context WITHOUT storageState (unauthenticated)
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        // Try to access protected route
        await page.goto('/profile');
        await page.waitForLoadState('networkidle');

        // Verify unified auth content is shown (redirected)
        const title = page.getByRole('heading', { name: 'Welcome to Ingrain' });
        await expect(title).toBeVisible();
      } finally {
        await context.close();
      }
    });
  });
});
