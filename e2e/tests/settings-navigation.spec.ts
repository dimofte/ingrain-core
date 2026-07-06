import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';

/**
 * Settings Navigation Tests
 *
 * Verifies:
 * - Settings link in dashboard footer works
 * - /profile redirects to /settings
 * - Settings page displays correctly
 * - Back navigation from settings works
 */
test.describe('Settings Navigation', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  const mockDashboardData = async (page: Page) => {
    await page.route('**/rest/v1/sections**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
      });
    });

    await page.route('**/rest/v1/lessons**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            id: '00000000-0000-0000-0000-000000000301',
            section_id: SECTION_ID,
            name: 'When Nothing Means Something',
            lesson_order: 1,
          },
        ]),
      });
    });

    await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { current_lesson_id: '00000000-0000-0000-0000-000000000301', completed_at: null },
        ]),
      });
    });

    // Course structure now fetches topics between sections and lessons.
    await page.route('**/rest/v1/topics**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Daily practice was replaced by quests (user_quests table).
    await page.route('**/rest/v1/user_quests**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ current_streak: 0, active_days: 1 }]),
      });
    });
  };

  test('settings link in footer navigates to settings', async ({ page }) => {
    await mockDashboardData(page);
    await page.goto('/');

    // Wait for footer to be visible
    const footer = page.getByTestId('dashboard-footer');
    await expect(footer).toBeVisible({ timeout: 10000 });

    // Click settings link
    const settingsLink = page.getByTestId('footer-settings');
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();

    // Verify navigation to settings
    await expect(page).toHaveURL(/\/settings/);
  });

  test('/profile redirects to /settings', async ({ page }) => {
    await mockDashboardData(page);

    // Navigate directly to /profile
    await page.goto('/profile');

    // Should redirect to /settings
    await expect(page).toHaveURL(/\/settings/, { timeout: 10000 });
  });

  test('settings page displays correctly', async ({ page }) => {
    await mockDashboardData(page);
    await page.goto('/settings');

    // Verify settings page content
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible({ timeout: 10000 });
  });

  test('settings page has back navigation to dashboard', async ({ page }) => {
    await mockDashboardData(page);
    await page.goto('/settings');

    // Wait for settings to load
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible({ timeout: 10000 });

    // Click back button
    const backButton = page.getByTestId('settings-back-button');
    await expect(backButton).toBeVisible();
    await backButton.click();

    // Verify navigation back to dashboard
    await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 10000 });
  });

  test('tab bar is visually hidden on dashboard', async ({ page }) => {
    await mockDashboardData(page);
    await page.goto('/');

    // Wait for dashboard to load
    await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 10000 });

    // Tab bar should be hidden (display: none per FR-006)
    const tabBar = page.locator('[role="tablist"]');
    await expect(tabBar).toBeHidden();
  });
});
