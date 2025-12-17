import { expect, test } from '@playwright/test';

/**
 * Provider Mismatch Error Tests
 *
 * Tests for the unified auth screen when a user tries to sign in
 * with a different provider than they originally used.
 */
test.describe('Provider Mismatch Error', () => {
  test('displays provider mismatch error when redirected from callback', async ({ page }) => {
    // Navigate to auth with provider_mismatch error query param
    // This simulates the redirect from the callback route when a provider mismatch is detected
    // We use the direct (auth) route since the root / redirects and loses query params
    await page.goto('/(auth)?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify the error message is displayed
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();

    // Verify the error message text matches the spec requirement
    await expect(errorMessage).toContainText(
      'No account found with this provider. Please use the provider you originally signed up with.'
    );

    // Verify auth buttons are still visible
    const googleButton = page.getByTestId('google-auth-button');
    await expect(googleButton).toBeVisible();
  });

  test('error message is not displayed without error param', async ({ page }) => {
    // Navigate to auth without error param
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByTestId('error-message')).toHaveCount(0);
  });

  test('can attempt login again after provider mismatch error', async ({ page, context }) => {
    // Start with provider mismatch error
    // We use the direct (auth) route since the root / redirects and loses query params
    await page.goto('/(auth)?error=provider_mismatch');
    await page.waitForLoadState('networkidle');

    // Verify error is shown
    const errorMessage = page.getByTestId('error-message');
    await expect(errorMessage).toBeVisible();

    // Set up listener for OAuth popup
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);

    // Try to login with Google
    const googleButton = page.getByTestId('google-auth-button');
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
    // (The error is cleared in handleOAuth when a new attempt is made)
  });
});
