import { expect, test, type Page, type Route } from '@playwright/test';

// Houseplant Basics › Light and Water › "Finding the Light — Practice". 3 screens:
// 0 mcq-single(✓b) · 1 mcq-multi(✓a,b) · 2 matching.
const PRACTICE_LESSON_ID = '563de99e-d73a-527d-8d18-a3a7cc483658';
const SECTION_ID = '45c28954-23dd-507e-83e4-89d44a52f64e';
const COURSE_ID = '92bac5fc-a126-52cb-bdc3-5a71b8b1205d';

// Screen index of the first multi-select exercise in this lesson.
const MULTISELECT_INDEX = 1;
// Correct option for each single-choice MCQ that precedes the multi-select, in order.
const LEADING_SINGLE_CORRECT = ['b'];

const LESSONS = [
  {
    id: PRACTICE_LESSON_ID,
    section_id: SECTION_ID,
    name: 'Finding the Light — Practice',
    description: 'Practice finding a good spot.',
    lesson_order: 2,
  },
];

/**
 * Helper to set up lesson-related API mocks. Only the `screens` endpoint is left
 * un-mocked so it reads the real seeded Houseplant Basics content.
 */
async function mockLessonApis(page: Page) {
  await page.route('**/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 2, course_id: COURSE_ID }]),
    });
  });

  await page.route('**/v1/lessons**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(LESSONS),
    });
  });

  await page.route('**/v1/me/lesson-progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });

  await page.route('**/v1/me/course-progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });

  // Mock mistakes API: GET /eligible returns none (no cross-lesson reviews); writes succeed.
  await page.route('**/v1/me/mistakes/**', async (route: Route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-Total-Count': '0' },
        body: '[]',
      });
    } else {
      // PUT (record), PATCH (attempt), POST .../mastered
      await route.fulfill({ status: 204 });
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
  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('verifies seeded practice lesson has correct screen structure', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // The practice lesson has 3 screens
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(3);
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

    // Select all correct options (a and b)
    await page.getByTestId('option-a').click();
    await page.getByTestId('option-b').click();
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

    // Select an incomplete set (only b; correct is a and b)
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
    // (only b; correct is a, b). The same-lesson retry is appended at the end,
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
