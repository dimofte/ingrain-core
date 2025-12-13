import { expect, test } from '@playwright/test';

test.describe('App loads correctly', () => {
  test('homepage renders without errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const root = page.locator('#root, [data-testid="app-root"]');
    await expect(root).toBeVisible({ timeout: 10000 });

    expect(consoleErrors).toEqual([]);
  });
});
