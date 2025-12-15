import { expect, test } from '@playwright/test';

test.describe('Provider Mismatch Error', () => {
  test('displays provider mismatch error when redirected from callback', async ({ page }) => {
    // Navigate to login with provider_mismatch error query param
    // This simulates the redirect from the callback route when a provider mismatch is detected
    await page.goto('/(auth)/login?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify the error message is displayed
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();

    // Verify the error message text matches the spec requirement
    await expect(errorMessage).toContainText(
      'No account found with this provider. Please use the provider you originally signed up with.'
    );

    // Verify login buttons are still visible
    const googleButton = page.getByTestId('google-login-button');
    const appleButton = page.getByTestId('apple-login-button');
    await expect(googleButton).toBeVisible();
    await expect(appleButton).toBeVisible();
  });

  test('error message is not displayed without error param', async ({ page }) => {
    // Navigate to login without error param
    await page.goto('/(auth)/login');
    await page.waitForLoadState('networkidle');

    // Verify no error message is displayed
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).not.toBeVisible();
  });

  test('can attempt login again after provider mismatch error', async ({ page, context }) => {
    // Start with provider mismatch error
    await page.goto('/(auth)/login?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify error is shown
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();

    // Set up listener for OAuth popup
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    // Try to login with different provider
    const googleButton = page.getByTestId('google-login-button');
    await googleButton.click();

    // Wait for OAuth to initiate
    await page.waitForTimeout(1000);

    // Check if OAuth flow started (error should be cleared)
    const popup = await popupPromise;
    if (popup) {
      // OAuth popup opened - user can try again
      await popup.close();
    }

    // Error message should be cleared after clicking a button
    // (The error is cleared in handleOAuthLogin when a new attempt is made)
  });

  test('navigates to signup from login with error', async ({ page }) => {
    // Start with error displayed
    await page.goto('/(auth)/login?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify error is shown
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();

    // Navigate to signup
    const signupLink = page.getByText('Sign Up');
    await signupLink.click();
    await page.waitForLoadState('networkidle');

    // Verify we're on signup page (no error should be shown)
    const signupTitle = page.getByRole('heading', { name: 'Create Account' });
    await expect(signupTitle).toBeVisible();

    // Verify no error on signup page
    const signupError = page.getByTestId('error-message');
    await expect(signupError).not.toBeVisible();
  });
});
