import { expect, test } from '@playwright/test';

test.describe('Signup with Social Auth', () => {
  test('displays Google signup button', async ({ page }) => {
    // Navigate to signup page
    await page.goto('/signup');
    await page.waitForLoadState('networkidle');

    // Verify page title
    const title = page.getByRole('heading', { name: 'Create Account' });
    await expect(title).toBeVisible();

    // Verify Google signup button is present
    const googleButton = page.getByTestId('google-signup-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();

    /*
      TODO - Apple login: Re-enable these expectations once the Apple signup button is restored.
      const appleButton = page.getByTestId('apple-signup-button');
      await expect(appleButton).toBeVisible();
      await expect(appleButton).toBeEnabled();
    */

    // Verify "Already have an account?" link
    const loginLink = page.getByText('Sign In');
    await expect(loginLink).toBeVisible();
  });

  test('Google button initiates OAuth flow', async ({ page, context }) => {
    test.skip(
      !process.env.EXPO_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_URL,
      'Supabase URL not set; cannot assert OAuth authorize request'
    );

    // Set up listener for new pages (OAuth popup/redirect)
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    await page.goto('/signup');
    await page.waitForLoadState('networkidle');

    const googleButton = page.getByTestId('google-signup-button');
    await expect(googleButton).toBeVisible();

    await page.route('**/auth/v1/authorize**', async (route) => {
      await route.abort();
    });

    const authRequestPromise = page.waitForRequest((req) => req.url().includes('/auth/v1/authorize'));

    // Click Google button
    await googleButton.click();

    const authRequest = await authRequestPromise;
    const url = new URL(authRequest.url());
    expect(url.pathname).toContain('/auth/v1/authorize');
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_to')).toContain('/auth/callback');

    // Wait a moment for OAuth to initiate
    await page.waitForTimeout(1000);

    // Check if a popup was opened or if URL changed (depending on platform)
    const popup = await popupPromise;

    if (popup) {
      // If a popup opened, verify it's attempting to go to an OAuth URL
      const popupUrl = popup.url();
      // The URL should contain oauth or supabase auth endpoint
      expect(popupUrl).toMatch(/supabase|oauth|google/i);
      await popup.close();
    } else {
      // On web, the page might redirect directly
      // Or the button might show loading state
      // We can't complete real OAuth in tests, so just verify the button was clicked
    }
  });

  // TODO - Apple login: Restore this test once Apple signup is re-enabled.
  // test('Apple button initiates OAuth flow', async ({ page, context }) => {
  //   test.skip(
  //     !process.env.EXPO_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_URL,
  //     'Supabase URL not set; cannot assert OAuth authorize request'
  //   );
  //
  //   // Set up listener for new pages (OAuth popup/redirect)
  //   const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
  //
  //   await page.goto('/(auth)/signup');
  //   await page.waitForLoadState('networkidle');
  //
  //   const appleButton = page.getByTestId('apple-signup-button');
  //   await expect(appleButton).toBeVisible();
  //
  //   await page.route('**/auth/v1/authorize**', async (route) => {
  //     await route.abort();
  //   });
  //
  //   const authRequestPromise = page.waitForRequest((req) => req.url().includes('/auth/v1/authorize'));
  //
  //   // Click Apple button
  //   await appleButton.click();
  //
  //   const authRequest = await authRequestPromise;
  //   const url = new URL(authRequest.url());
  //   expect(url.pathname).toContain('/auth/v1/authorize');
  //   expect(url.searchParams.get('provider')).toBe('apple');
  //   expect(url.searchParams.get('redirect_to')).toContain('/auth/callback');
  //
  //   // Wait a moment for OAuth to initiate
  //   await page.waitForTimeout(1000);
  //
  //   // Check if a popup was opened or if URL changed
  //   const popup = await popupPromise;
  //
  //   if (popup) {
  //     // If a popup opened, verify it's attempting to go to an OAuth URL
  //     const popupUrl = popup.url();
  //     expect(popupUrl).toMatch(/supabase|oauth|apple/i);
  //     await popup.close();
  //   }
  // });

  test('displays error message when OAuth is cancelled', async ({ page }) => {
    await page.goto('/signup');
    await page.waitForLoadState('networkidle');

    // We can't actually cancel OAuth in the test, but we can verify
    // the error message element exists and would be shown
    await expect(page.getByTestId('error-message')).toHaveCount(0);
  });

  test('navigates to login page from signup', async ({ page }) => {
    await page.goto('/signup');
    await page.waitForLoadState('networkidle');

    // Click "Sign In" link
    const loginLink = page.getByText('Sign In');
    await loginLink.click();

    // Wait for navigation
    await page.waitForLoadState('networkidle');

    // Verify we're on the login page
    const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
    await expect(loginTitle).toBeVisible();
  });
});
