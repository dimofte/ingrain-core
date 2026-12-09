import type { Page } from '@playwright/test';

/**
 * Answers the app's `GET /v1/auth/providers` with `providers` (or `status` with no list), so
 * the auth screen's OAuth buttons do not depend on whether the API under test has a Google
 * client configured (local and CI APIs usually do not). Call before navigating.
 */
export async function stubAuthProviders(
  page: Page,
  providers: string[],
  status = 200
): Promise<void> {
  await page.route('**/v1/auth/providers', (route) =>
    route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(status === 200 ? { providers } : { error: { code: 'INTERNAL' } }),
    })
  );
}
