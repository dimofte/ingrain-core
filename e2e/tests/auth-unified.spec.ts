import { expect, test } from '@playwright/test';

const hasE2EAuth =
  !!(process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL) &&
  !!(process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) &&
  !!process.env.E2E_TEST_EMAIL &&
  !!process.env.E2E_TEST_PASSWORD;

test.describe('Unified Auth Screen', () => {
  test('displays unified auth screen with Google button', async ({ page }) => {
    // Navigate to auth screen (root of auth group)
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify unified auth title
    const title = page.getByRole('heading', { name: 'Welcome to eql' });
    await expect(title).toBeVisible();

    // Verify subtitle
    const subtitle = page.getByText('Sign in to continue');
    await expect(subtitle).toBeVisible();

    // Verify Google auth button is present
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();
  });

  test('no separate login/signup links visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify no "Sign Up" link (old signup flow)
    await expect(page.getByRole('link', { name: 'Sign Up' })).not.toBeVisible();

    // Verify no "Sign In" link (old login flow)
    await expect(page.getByRole('link', { name: 'Sign In' })).not.toBeVisible();

    // Verify no "Don't have an account?" prompt
    await expect(page.getByText("Don't have an account?")).not.toBeVisible();

    // Verify no "Already have an account?" prompt
    await expect(page.getByText('Already have an account?')).not.toBeVisible();
  });

  test('Google button initiates OAuth flow', async ({ page, context }) => {
    test.skip(
      !process.env.EXPO_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_URL,
      'Supabase URL not set; cannot assert OAuth authorize request'
    );

    // Set up listener for new pages (OAuth popup/redirect)
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();

    await page.route('**/auth/v1/authorize**', async (route) => {
      await route.abort();
    });

    const authRequestPromise = page.waitForRequest((req) =>
      req.url().includes('/auth/v1/authorize')
    );

    // Click Google button
    await googleButton.click();

    const authRequest = await authRequestPromise;
    const url = new URL(authRequest.url());
    expect(url.pathname).toContain('/auth/v1/authorize');
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_to')).toContain('/auth/callback');
    // Verify no flow parameter in redirect URL
    expect(url.searchParams.get('redirect_to')).not.toContain('flow=');

    // Wait a moment for OAuth to initiate
    await page.waitForTimeout(1000);

    // Check if a popup was opened or if URL changed
    const popup = await popupPromise;

    if (popup) {
      // If a popup opened, verify it's attempting to go to an OAuth URL
      const popupUrl = popup.url();
      expect(popupUrl).toMatch(/supabase|oauth|google/i);
      await popup.close();
    }
  });

  test('error message displays on OAuth failure', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Verify no error message initially
    await expect(page.getByTestId('error-message')).toHaveCount(0);

    // Navigate to auth with error param (simulating OAuth failure redirect)
    // Use direct (auth) route since root / redirects and loses query params
    await page.goto('/(auth)?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify error message is displayed
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();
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
        const title = page.getByRole('heading', { name: 'Welcome to eql' });
        await expect(title).toBeVisible();
      } finally {
        await context.close();
      }
    });
  });
});
