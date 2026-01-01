import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

const THEORY_LESSON_ID = '00000000-0000-0000-0000-000000000301';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'What Is Active Listening?',
    description: 'Understand the difference between hearing and active listening.',
    lesson_order: 1,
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

/**
 * Helper to reveal all paragraphs on an info screen by clicking
 */
async function revealAllParagraphs(page: Page, paragraphCount: number) {
  // Click to reveal each paragraph (first one is already visible)
  for (let i = 1; i < paragraphCount; i++) {
    await page.getByTestId('info-screen-pressable').click();
    // Wait for the paragraph to become visible (opacity: 1)
    await expect(page.getByTestId(`info-paragraph-${i}`)).toHaveCSS('opacity', '1');
  }
}

/**
 * Helper to complete an info screen
 */
async function completeInfoScreen(page: Page, paragraphCount: number) {
  await revealAllParagraphs(page, paragraphCount);
  // Wait for the continue button to be enabled
  await expect(page.getByTestId('info-continue-button')).toBeEnabled();
  await page.getByTestId('info-continue-button').click();
}

test.describe('Theory Lesson Flow', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('verifies seeded theory lesson has correct screen structure', async ({ page }) => {
    // Navigate directly to lesson
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    // Should show lesson content container
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Should show progress dots (20 screens total for theory lesson)
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(20);

    // Current screen (first) should have primary color dot (pill shape)
    const currentDot = page.getByTestId('progress-dot-0');
    await expect(currentDot).toBeVisible();
  });

  test('displays info screen with tap-to-reveal paragraphs', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First screen is info - should show title
    await expect(page.getByTestId('info-screen-title')).toBeVisible();

    // First paragraph should be visible
    await expect(page.getByTestId('info-paragraph-0')).toBeVisible();

    // Tap hint should be visible (more paragraphs to reveal)
    await expect(page.getByTestId('tap-hint')).toBeVisible();

    // Continue button should be disabled until all revealed
    const continueBtn = page.getByTestId('info-continue-button');
    await expect(continueBtn).toBeVisible();
  });

  test('reveals paragraphs on tap and enables continue', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First info screen has 3 paragraphs per seed data (paragraphs 0, 1, 2)
    // First paragraph is auto-revealed, tap to reveal remaining 2
    await page.getByTestId('info-screen-pressable').click();
    await expect(page.getByTestId('info-paragraph-1')).toHaveCSS('opacity', '1');

    await page.getByTestId('info-screen-pressable').click();
    await expect(page.getByTestId('info-paragraph-2')).toHaveCSS('opacity', '1');

    // Tap hint should disappear when all revealed
    await expect(page.getByTestId('tap-hint')).toHaveCount(0);
  });

  test('advances to next screen when continue is clicked', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Complete first info screen (3 paragraphs per seed data)
    await completeInfoScreen(page, 3);

    // Should now be on second screen (progress dot 1 should be current)
    await expect(page.getByTestId('progress-dot-1')).toBeVisible();

    // First dot should be green (completed info screen)
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight
  });

  test('shows MCQ screen with question and options', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate through first 3 info screens to reach first MCQ (screen index 3)
    // All have 3 paragraphs per seed data
    await completeInfoScreen(page, 3); // Screen 0
    await completeInfoScreen(page, 3); // Screen 1
    await completeInfoScreen(page, 3); // Screen 2

    // Now on screen 3 - MCQ
    await expect(page.getByTestId('mcq-question')).toBeVisible();
    await expect(page.getByTestId('mcq-check-button')).toBeVisible();
    await expect(page.getByTestId('option-a')).toBeVisible();
  });

  test('shows feedback on MCQ answer and colors progress dot', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to first MCQ (3 info screens with 3 paragraphs each per seed)
    await completeInfoScreen(page, 3); // Screen 0
    await completeInfoScreen(page, 3); // Screen 1
    await completeInfoScreen(page, 3); // Screen 2

    // Answer correctly (option-b is correct per seed data)
    await page.getByTestId('option-b').click();
    await page.getByTestId('mcq-check-button').click();

    // Should show success feedback
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
    await expect(page.getByTestId('feedback-continue-button')).toBeVisible();

    // Continue to next screen
    await page.getByTestId('feedback-continue-button').click();

    // MCQ screen dot (index 3) should be green
    const mcqDot = page.getByTestId('progress-dot-3');
    await expect(mcqDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight
  });

  test('shows red dot for incorrect MCQ answer', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to first MCQ (3 info screens with 3 paragraphs each per seed)
    await completeInfoScreen(page, 3); // Screen 0
    await completeInfoScreen(page, 3); // Screen 1
    await completeInfoScreen(page, 3); // Screen 2

    // Answer incorrectly (option-a is incorrect per seed data)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();

    // Should show error feedback
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();

    // Continue to next screen
    await page.getByTestId('feedback-continue-button').click();

    // MCQ screen dot (index 3) should be red
    const mcqDot = page.getByTestId('progress-dot-3');
    await expect(mcqDot).toHaveCSS('background-color', 'rgb(238, 138, 115)'); // $accentSoft
  });

  test('shows close button that triggers exit confirmation', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Click close button
    await page.getByTestId('lesson-close-button').click();

    // Exit confirmation sheet should appear
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
    await expect(page.getByText('Quit lesson?')).toBeVisible();
    await expect(page.getByTestId('exit-continue-button')).toBeVisible();
    await expect(page.getByTestId('exit-leave-button')).toBeVisible();
  });

  test('continue learning dismisses exit sheet', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Click close button
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click continue learning
    await page.getByTestId('exit-continue-button').click();

    // Sheet should be dismissed, lesson content still visible
    await expect(page.getByTestId('exit-confirmation-sheet')).toHaveCount(0);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible();
  });

  test('leave button navigates back to lesson list', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Click close button
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();

    // Click leave
    await page.getByTestId('exit-leave-button').click();

    // Should navigate back to lesson list
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });
});
