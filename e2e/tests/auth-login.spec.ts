import { expect, test } from '@playwright/test';

test.describe('Login with Social Auth', () => {
  test('displays Google and Apple login buttons', async ({ page }) => {
    // Navigate to login page
    await page.goto('/(auth)/login');
    await page.waitForLoadState('networkidle');

    // Verify page title
    const title = page.getByRole('heading', { name: 'Welcome Back' });
    await expect(title).toBeVisible();

    // Verify Google login button is present
    const googleButton = page.getByTestId('google-login-button');
    await expect(googleButton).toBeVisible();
    await expect(googleButton).toBeEnabled();

    // Verify Apple login button is present
    const appleButton = page.getByTestId('apple-login-button');
    await expect(appleButton).toBeVisible();
    await expect(appleButton).toBeEnabled();

    // Verify "Don't have an account?" link
    const signupLink = page.getByText('Sign Up');
    await expect(signupLink).toBeVisible();
  });

  test('navigates to signup page from login', async ({ page }) => {
    await page.goto('/(auth)/login');
    await page.waitForLoadState('networkidle');

    // Click "Sign Up" link
    const signupLink = page.getByText('Sign Up');
    await signupLink.click();

    // Wait for navigation
    await page.waitForLoadState('networkidle');

    // Verify we're on the signup page
    const signupTitle = page.getByRole('heading', { name: 'Create Account' });
    await expect(signupTitle).toBeVisible();
  });

  test('Google button initiates OAuth flow', async ({ page, context }) => {
    test.skip(
      !process.env.EXPO_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_URL,
      'Supabase URL not set; cannot assert OAuth authorize request'
    );

    // Set up listener for new pages (OAuth popup/redirect)
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    await page.goto('/(auth)/login');
    await page.waitForLoadState('networkidle');

    const googleButton = page.getByTestId('google-login-button');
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

    // Check if a popup was opened or if URL changed
    const popup = await popupPromise;

    if (popup) {
      // If a popup opened, verify it's attempting to go to an OAuth URL
      const popupUrl = popup.url();
      expect(popupUrl).toMatch(/supabase|oauth|google/i);
      await popup.close();
    }
  });
});

test.describe('Auth Guard with storageState', () => {
  test('authenticated user can access protected routes', async ({ page }) => {
    // This test uses the storageState from global-setup, so user is already authenticated
    await page.goto('/(tabs)');
    await page.waitForLoadState('networkidle');

    // Should not redirect to login (would redirect if not authenticated)
    const url = page.url();
    expect(url).not.toContain('/(auth)/login');
    expect(url).toContain('/(tabs)');
  });

  test('unauthenticated user redirects to login', async ({ browser }) => {
    // Create a new context WITHOUT storageState (unauthenticated)
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Try to access protected route
      await page.goto('/(tabs)');
      await page.waitForLoadState('networkidle');

      // Should redirect to login
      const url = page.url();
      expect(url).toContain('/(auth)/login');

      // Verify login page content
      const loginTitle = page.getByRole('heading', { name: 'Welcome Back' });
      await expect(loginTitle).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
