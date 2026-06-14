import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 1 › Topic 1 › "When Nothing Means Something — Practice".
// 8 screens: 0 mcq-single(✓b) · 1 mcq-multi(✓a,c) · 2 matching · 3 single · 4 single · 5 multi · 6 single · 7 single.
const PRACTICE_LESSON_ID = '9d5bf58d-65d0-55f8-a474-3bb611de7595';
const SECTION_ID = 'd1664e1a-e545-52ff-9c0c-9742740c1a95';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';

const LESSONS = [
  {
    id: PRACTICE_LESSON_ID,
    section_id: SECTION_ID,
    name: 'When Nothing Means Something — Practice',
    description: 'Practice spotting and answering bids.',
    lesson_order: 2,
  },
];

/**
 * Helper to set up lesson-related API mocks. Only the `screens` endpoint is left
 * un-mocked so it reads the real seeded Couple Foundations content.
 */
async function mockLessonApis(page: Page) {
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

  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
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

/**
 * Answer the first screen (mcq-single, correct option = b per seed) correctly and
 * advance, leaving the player on screen index 1 (the multi-select). Answering
 * correctly avoids appending a same-lesson retry, keeping the dot indices stable.
 */
async function advancePastFirstMcq(page: Page) {
  await page.getByTestId('option-b').click();
  await page.getByTestId('mcq-check-button').click();
  await page.getByTestId('feedback-continue-button').click();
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

    // Practice lesson has 8 screens per seed
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(8);
  });

  test('displays MCQ screen (first exercise type)', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First screen is an MCQ (mcq-single)
    await expect(page.getByTestId('mcq-question')).toBeVisible();
    await expect(page.getByTestId('mcq-check-button')).toBeVisible();
  });

  test('shows green dot for correct MCQ answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer correctly (option-b is correct in seed)
    await page.getByTestId('option-b').click();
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

    // Answer incorrectly (option-a is incorrect in seed; correct is b)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();

    // Verify error feedback shows
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // First dot should be red
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('displays multi-select screen (screen 2)', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate past the first MCQ; screen index 1 is the multi-select per seed
    await advancePastFirstMcq(page);

    // Should now be on the multi-select screen (index 1)
    await expect(page.getByTestId('multiselect-question')).toBeVisible();
    await expect(page.getByTestId('multiselect-hint')).toBeVisible();
    await expect(page.getByTestId('multiselect-check-button')).toBeVisible();
  });

  test('shows green dot for correct multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate past the first MCQ to the multi-select (index 1)
    await advancePastFirstMcq(page);

    // Select correct options (a and c in seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('option-c').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show success feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at index 1 (the multi-select) should be green
    const multiSelectDot = page.getByTestId('progress-dot-1');
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(163, 184, 153)');
  });

  test('shows red dot for incorrect multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate past the first MCQ to the multi-select (index 1)
    await advancePastFirstMcq(page);

    // Select a wrong option (only b; correct is a and c)
    await page.getByTestId('option-b').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show error feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at index 1 should be red
    const multiSelectDot = page.getByTestId('progress-dot-1');
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('shows mixed red/green dots for mixed correct/incorrect answers', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer first MCQ correctly (option-b is correct per seed)
    await page.getByTestId('option-b').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Answer the multi-select (index 1) incorrectly (only b; correct is a and c)
    await page.getByTestId('option-b').click();
    await page.getByTestId('multiselect-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // First dot should be green (correct MCQ)
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight

    // Second dot should be red (incorrect multi-select)
    const secondDot = page.getByTestId('progress-dot-1');
    await expect(secondDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft

    // Current (third) dot should be primary color
    const thirdDot = page.getByTestId('progress-dot-2');
    await expect(thirdDot).toHaveCSS('background-color', 'rgb(78, 138, 150)'); // $primary (Aegean)
  });
});
