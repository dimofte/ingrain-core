import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

const PRACTICE_LESSON_ID = '00000000-0000-0000-0000-000000000302';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';

const LESSONS = [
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

  // Mock mistakes API to return empty (no cross-lesson reviews)
  await page.route('**/rest/v1/user_exercise_mistakes**', async (route: Route) => {
    const method = route.request().method();
    if (method === 'GET') {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/0' },
        body: '[]',
      });
    } else {
      // Accept POST/PATCH requests for mistake recording
      await route.fulfill({ status: 201, body: '{}' });
    }
  });
}

test.describe('Practice Lesson Flow', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('verifies seeded practice lesson has correct screen structure', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Practice lesson has 3 exercises per current seed (shortened)
    // Screen 0: MCQ, Screen 1: MCQ, Screen 2: Multi-select
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(3);
  });

  test('displays MCQ screen (first exercise type)', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First screen is MCQ
    await expect(page.getByTestId('mcq-question')).toBeVisible();
    await expect(page.getByTestId('mcq-check-button')).toBeVisible();
  });

  test('shows green dot for correct MCQ answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer correctly (option-a is correct in seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();

    // Verify feedback shows
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // First dot should be green
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight
  });

  test('shows red dot for incorrect MCQ answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer incorrectly (option-b is incorrect in seed)
    await page.getByTestId('option-b').click();
    await page.getByTestId('mcq-check-button').click();

    // Verify error feedback shows
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // First dot should be red
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('displays multi-select screen (screen 3)', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate through first 2 MCQ screens (per seed structure: MCQ, MCQ, Multi-select)
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('option-a').click();
      await page.getByTestId('mcq-check-button').click();
      await page.getByTestId('feedback-continue-button').click();
    }

    // Should now be on multi-select screen (index 2)
    await expect(page.getByTestId('multiselect-question')).toBeVisible();
    await expect(page.getByTestId('multiselect-hint')).toBeVisible();
    await expect(page.getByTestId('multiselect-check-button')).toBeVisible();
  });

  test('shows green dot for correct multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate through first 2 MCQ screens (per seed structure)
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('option-a').click();
      await page.getByTestId('mcq-check-button').click();
      await page.getByTestId('feedback-continue-button').click();
    }

    // On multi-select screen - select correct options (a and c in seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('option-c').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show success feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at index 2 should be green
    const multiSelectDot = page.getByTestId('progress-dot-2');
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(163, 184, 153)');
  });

  test('shows red dot for incorrect multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate through first 2 MCQ screens (per seed structure)
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('option-a').click();
      await page.getByTestId('mcq-check-button').click();
      await page.getByTestId('feedback-continue-button').click();
    }

    // On multi-select - select wrong option (only b, missing a and c)
    await page.getByTestId('option-b').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show error feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at index 2 should be red
    const multiSelectDot = page.getByTestId('progress-dot-2');
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('shows mixed red/green dots for mixed correct/incorrect answers', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer first MCQ correctly (option-a is correct per seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Answer second MCQ incorrectly (option-a is incorrect for 2nd MCQ, option-b is correct per seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // First dot should be green (correct answer)
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight

    // Second dot should be red (incorrect answer)
    const secondDot = page.getByTestId('progress-dot-1');
    await expect(secondDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft

    // Current (third) dot should be primary color
    const thirdDot = page.getByTestId('progress-dot-2');
    await expect(thirdDot).toHaveCSS('background-color', 'rgb(78, 138, 150)'); // $primary (Aegean)
  });
});
