import { expect, test } from '@playwright/test';
import { stubAuthProviders } from '../helpers/authProviders';

const hasE2EAuth =
  !!process.env.EXPO_PUBLIC_API_URL &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

test.describe('Unified Auth Screen', () => {
  test('displays unified auth screen with Google button', async ({ page }) => {
    await stubAuthProviders(page, ['google']);
    // Navigate to auth screen (root of auth group)
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify unified auth title
    const title = page.getByRole('heading', { name: 'Welcome to Ingrain' });
    await expect(title).toBeVisible();

    // Verify subtitle
    const subtitle = page.getByText('Sign in to continue');
    await expect(subtitle).toBeVisible();

    // Verify Google auth button is present
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();
  });

  test('offers both email and Google entry points', async ({ page }) => {
    await stubAuthProviders(page, ['google']);
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Email OTP is the primary path; Google sits alongside it. This replaces an older
    // assertion that the screen had NO signup affordance, which email registration adds.
    await expect(page.getByTestId('email-input')).toBeVisible();
    await expect(page.getByTestId('send-code-button')).toBeVisible();
    await expect(page.getByTestId('google-auth-button')).toBeVisible();
    await expect(page.getByTestId('register-link')).toBeVisible();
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
    // Verify no flow parameter in redirect URL
    expect(url.searchParams.get('redirect')).not.toContain('flow=');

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

  // The API lists Google only when its client ID and secret are set (prod launches without).
  for (const [label, providers, status] of [
    ['offers no provider', [], 200],
    ['cannot be reached', [], 500],
  ] as const) {
    test(`hides Google and the "or" divider when the API ${label}`, async ({ page }) => {
      await stubAuthProviders(page, [...providers], status);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page.getByTestId('email-input')).toBeVisible();
      await expect(page.getByTestId('google-auth-button')).toHaveCount(0);
      await expect(page.getByText('or', { exact: true })).toHaveCount(0);
    });
  }

  test('no error message is shown on a clean load', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByTestId('feedback-error')).toHaveCount(0);
  });
});

test.describe('Apple Auth Button (Feature Flag)', () => {
  test('Apple button visible when feature flag enabled', async ({ page }) => {
    // This test requires EXPO_PUBLIC_APPLE_AUTH_ENABLED=true at build time
    // Skip if not in a build that has Apple enabled
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const appleButton = page.getByTestId('apple-auth-button');
    const isAppleEnabled = process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true';

    if (isAppleEnabled) {
      await expect(appleButton).toBeVisible();
      await expect(appleButton).toBeEnabled();
    } else {
      // When Apple is disabled, button should not exist
      await expect(appleButton).toHaveCount(0);
    }
  });

  test('Apple button hidden when feature flag disabled', async ({ page }) => {
    // Default build should have Apple disabled
    const isAppleEnabled = process.env.EXPO_PUBLIC_APPLE_AUTH_ENABLED === 'true';

    test.skip(isAppleEnabled, 'Apple auth is enabled; cannot test disabled state');

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Apple button should not be visible
    const appleButton = page.getByTestId('apple-auth-button');
    await expect(appleButton).toHaveCount(0);
  });
});

test.describe('Auth Guard (Unified)', () => {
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

    test('unauthenticated user redirects to unified auth', async ({ browser }) => {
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
