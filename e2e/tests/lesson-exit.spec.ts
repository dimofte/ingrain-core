import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

const THEORY_LESSON_ID = '00000000-0000-0000-0000-000000000301';
const PRACTICE_LESSON_ID = '00000000-0000-0000-0000-000000000302';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'What Is Active Listening?',
    description: 'Understand the difference between hearing and active listening.',
    lesson_order: 1,
  },
  {
    id: PRACTICE_LESSON_ID,
    section_id: SECTION_ID,
    name: 'Reflecting Feelings',
    description: 'Practice naming emotions to show understanding.',
    lesson_order: 2,
  },
];

/**
 * Helper to set up lesson-related API mocks
 */
async function mockLessonApis(page: Page) {
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        { id: SECTION_ID, section_order: 1, course_id: '00000000-0000-0000-0000-000000000101' },
      ]),
    });
  });

  await page.route('**/rest/v1/lessons**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(LESSONS),
    });
  });

  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });
}

test.describe('Exit Confirmation Flow', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('shows exit confirmation sheet when close button is clicked', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Click the close (X) button
    await page.getByTestId('lesson-close-button').click();

    // Exit confirmation sheet should appear
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
  });

  test('exit sheet has correct title and buttons', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('lesson-close-button').click();

    // Check title
    await expect(page.getByTestId('exit-sheet-title')).toHaveText('Quit lesson?');

    // Check primary button
    const continueButton = page.getByTestId('exit-continue-button');
    await expect(continueButton).toBeVisible();
    await expect(continueButton).toHaveText('Continue learning');

    // Check ghost-danger button
    const leaveButton = page.getByTestId('exit-leave-button');
    await expect(leaveButton).toBeVisible();
    await expect(leaveButton).toHaveText('Leave');
  });

  test('continue learning button dismisses sheet and keeps user on lesson', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Open exit sheet
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click continue learning
    await page.getByTestId('exit-continue-button').click();

    // Sheet should be dismissed
    await expect(page.getByTestId('exit-confirmation-sheet')).toHaveCount(0);

    // User should still be on lesson content
    await expect(page.getByTestId('lesson-content-container')).toBeVisible();

    // URL should still be the lesson
    expect(page.url()).toContain(`/lessons/${THEORY_LESSON_ID}`);
  });

  test('leave button navigates back to lesson list', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Open exit sheet
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click leave
    await page.getByTestId('exit-leave-button').click();

    // Should navigate back to lesson list
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });

  test('overlay tap dismisses sheet (same as continue learning)', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Open exit sheet
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click the overlay (dark backdrop)
    await page.getByTestId('exit-sheet-overlay').click();

    // Sheet should be dismissed
    await expect(page.getByTestId('exit-confirmation-sheet')).toHaveCount(0);

    // User should still be on lesson content
    await expect(page.getByTestId('lesson-content-container')).toBeVisible();
  });

  test('exit confirmation works on practice lesson too', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Open exit sheet
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click leave
    await page.getByTestId('exit-leave-button').click();

    // Should navigate back to lesson list
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });

  test('exit confirmation can be dismissed and reopened multiple times', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First open and close
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
    await page.getByTestId('exit-continue-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toHaveCount(0);

    // Second open and close via overlay
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
    await page.getByTestId('exit-sheet-overlay').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toHaveCount(0);

    // Third open and leave
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
    await page.getByTestId('exit-leave-button').click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });

  test('exit confirmation works mid-lesson after progress', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Complete first info screen (3 paragraphs per seed, first auto-revealed so 2 clicks needed)
    await page.getByTestId('info-screen-pressable').click();
    await page.getByTestId('info-screen-pressable').click();
    await expect(page.getByTestId('info-continue-button')).toBeEnabled();
    await page.getByTestId('info-continue-button').click();

    // Now on second screen - verify progress
    await expect(page.getByTestId('progress-dot-0')).toHaveCSS(
      'background-color',
      'rgb(163, 184, 153)' // $successLight
    );

    // Open exit confirmation
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Leave
    await page.getByTestId('exit-leave-button').click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });
});
