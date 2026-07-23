import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 2 (Why You Lose Your Mind in Fights) › Topic 2 ›
// "The Hijacked Brain — Practice". 9 screens (per seed):
// 0 mcq-single(✓b) · 1 mcq-multi(✓a,c,d) · 2 mcq-multi(✓a,b,d) · 3 mcq-single(✓c) ·
// 4 mcq-single(✓a) · 5 mcq-single(✓c) · 6 matching · 7 mcq-single(✓b) · 8 mcq-single(✓c).
const PRACTICE_LESSON_ID = '3ac55202-b3ce-5d62-8628-5b89adad3eba';
const SECTION_ID = '34f9b3cb-52b1-55c0-90ac-4d6b4f207123';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';

// Screen index of the first multi-select exercise in this lesson.
const MULTISELECT_INDEX = 1;
// Correct option for each single-choice MCQ that precedes the multi-select, in order.
const LEADING_SINGLE_CORRECT = ['b'];

const LESSONS = [
  {
    id: PRACTICE_LESSON_ID,
    section_id: SECTION_ID,
    name: 'The Hijacked Brain — Practice',
    description: 'Practice spotting the hijacked brain in conflict.',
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
      body: JSON.stringify([{ id: SECTION_ID, section_order: 2, course_id: COURSE_ID }]),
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
 * Answer the current single-choice MCQ with the given correct option and advance.
 * Answering correctly avoids appending a same-lesson retry, keeping dot indices stable.
 */
async function answerSingleCorrectAndContinue(page: Page, correct: string) {
  await page.getByTestId(`option-${correct}`).click();
  await page.getByTestId('mcq-check-button').click();
  await page.getByTestId('feedback-continue-button').click();
}

/**
 * Walk the single-choice MCQs (screens 0..MULTISELECT_INDEX-1), answering each
 * correctly, to land the player on the multi-select screen.
 */
async function advanceToMultiSelect(page: Page) {
  for (let i = 0; i < MULTISELECT_INDEX; i++) {
    await answerSingleCorrectAndContinue(page, LEADING_SINGLE_CORRECT[i]);
  }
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

    // Practice lesson has 9 screens per seed
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(9);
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

    // Answer correctly (option-b is correct for screen 0 in seed)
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

  test('displays multi-select screen', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate past the leading single-choice MCQs to the multi-select screen
    await advanceToMultiSelect(page);

    // Should now be on the multi-select screen
    await expect(page.getByTestId('multiselect-question')).toBeVisible();
    await expect(page.getByTestId('multiselect-hint')).toBeVisible();
    await expect(page.getByTestId('multiselect-check-button')).toBeVisible();
  });

  test('shows green dot for correct multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to the multi-select screen
    await advanceToMultiSelect(page);

    // Select all correct options (a, c, d for the screen-1 multi-select in seed)
    await page.getByTestId('option-a').click();
    await page.getByTestId('option-c').click();
    await page.getByTestId('option-d').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show success feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at the multi-select index should be green
    const multiSelectDot = page.getByTestId(`progress-dot-${MULTISELECT_INDEX}`);
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(163, 184, 153)');
  });

  test('shows red dot for incorrect multi-select answer', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to the multi-select screen
    await advanceToMultiSelect(page);

    // Select an incomplete set (only b; correct is a, c and d)
    await page.getByTestId('option-b').click();
    await page.getByTestId('multiselect-check-button').click();

    // Should show error feedback
    await expect(page.getByTestId('multiselect-feedback')).toBeVisible();
    await page.getByTestId('feedback-continue-button').click();

    // Dot at the multi-select index should be red
    const multiSelectDot = page.getByTestId(`progress-dot-${MULTISELECT_INDEX}`);
    await expect(multiSelectDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('shows mixed red/green dots for mixed correct/incorrect answers', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Answer screen 0 (single-choice MCQ) correctly (option-b is correct per seed)
    await page.getByTestId('option-b').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Answer screen 1 (multi-select) incorrectly — pick an incomplete set
    // (only b; correct is a, c, d). The same-lesson retry is appended at the end,
    // so it does not shift the leading dot indices asserted below.
    await page.getByTestId('option-b').click();
    await page.getByTestId('multiselect-check-button').click();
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
