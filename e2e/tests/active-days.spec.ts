import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';

/**
 * Active Days Tests
 *
 * Verifies:
 * - Day counter displays correct value in footer
 * - Day 1 shown for first-time users (active_days=0)
 * - Day X shown for returning users based on active_days count
 */
test.describe('Active Days Display', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  const mockDashboardWithDays = async (page: Page, activeDays: number) => {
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
        body: JSON.stringify([{ current_streak: 0, active_days: activeDays }]),
      });
    });
  };

  test('displays Day 1 for new users with 0 active days', async ({ page }) => {
    await mockDashboardWithDays(page, 0);
    await page.goto('/');

    const footer = page.getByTestId('dashboard-footer');
    await expect(footer).toBeVisible({ timeout: 10000 });
    await expect(footer).toContainText('Day 1');
  });

  test('displays Day 5 for users with 5 active days', async ({ page }) => {
    await mockDashboardWithDays(page, 5);
    await page.goto('/');

    const footer = page.getByTestId('dashboard-footer');
    await expect(footer).toBeVisible({ timeout: 10000 });
    await expect(footer).toContainText('Day 5');
  });

  test('displays Day 30 for users with 30 active days', async ({ page }) => {
    await mockDashboardWithDays(page, 30);
    await page.goto('/');

    const footer = page.getByTestId('dashboard-footer');
    await expect(footer).toBeVisible({ timeout: 10000 });
    await expect(footer).toContainText('Day 30');
  });

  test('day counter appears in footer-day section', async ({ page }) => {
    await mockDashboardWithDays(page, 7);
    await page.goto('/');

    const daySection = page.getByTestId('footer-day');
    await expect(daySection).toBeVisible({ timeout: 10000 });
    await expect(daySection).toContainText('Day 7');
  });
});
