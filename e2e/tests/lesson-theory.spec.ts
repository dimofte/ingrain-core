import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 3 (Where Friendship Lives) › Topic 1 ›
// "Bids for Connection — The Hidden Language" (theory). 10 screens:
// info×3, MCQ, info, MCQ, info×2, MCQ, info.
const THEORY_LESSON_ID = '13394d17-7c1a-5299-a837-861c3f7e209e';
const SECTION_ID = '58df2f8c-ad66-5c7e-946a-360440573eb7';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'Bids for Connection — The Hidden Language',
    description: 'How small, everyday bids shape connection.',
    lesson_order: 1,
  },
];

// Paragraph counts per info screen, in screen order.
// Screen: 1 info(2) · 2 info(2) · 3 info(3) · 4 MCQ · 5 info(3) · 6 MCQ · 7 info(3) · 8 info(2) · 9 MCQ · 10 info(1)
const INFO_PARAGRAPHS_BEFORE_FIRST_MCQ = [2, 2, 3];

/**
 * Helper to set up lesson-related API mocks. Only the `screens` endpoint is left
 * un-mocked so it reads the real seeded Couple Foundations content.
 */
async function mockLessonApis(page: Page) {
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 3, course_id: COURSE_ID }]),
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

/**
 * Walk the info screens that precede the first MCQ (screen index 4).
 */
async function advanceToFirstMcq(page: Page) {
  for (const count of INFO_PARAGRAPHS_BEFORE_FIRST_MCQ) {
    await completeInfoScreen(page, count);
  }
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

    // Should show progress dots (10 screens total for this theory lesson per seed)
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(10);

    // Current screen (first) should have primary color dot (pill shape)
    const currentDot = page.getByTestId('progress-dot-0');
    await expect(currentDot).toBeVisible();
  });

  test('displays info screen with tap-to-reveal paragraphs', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First paragraph should be visible (info screens in this lesson have no title)
    await expect(page.getByTestId('info-paragraph-0')).toBeVisible();

    // Tap hint should be visible (more paragraphs to reveal)
    await expect(page.getByTestId('tap-hint')).toBeVisible();

    // Continue button should be visible
    const continueBtn = page.getByTestId('info-continue-button');
    await expect(continueBtn).toBeVisible();
  });

  test('reveals paragraphs on tap and enables continue', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // First info screen has 2 paragraphs per seed data (paragraphs 0, 1)
    // First paragraph is auto-revealed, tap to reveal the remaining one
    await page.getByTestId('info-screen-pressable').click();
    await expect(page.getByTestId('info-paragraph-1')).toHaveCSS('opacity', '1');

    // Tap hint should disappear when all revealed
    await expect(page.getByTestId('tap-hint')).toHaveCount(0);
  });

  test('advances to next screen when continue is clicked', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Complete first info screen (2 paragraphs per seed data)
    await completeInfoScreen(page, 2);

    // Should now be on second screen (progress dot 1 should be current)
    await expect(page.getByTestId('progress-dot-1')).toBeVisible();

    // First dot should be green (completed info screen)
    const firstDot = page.getByTestId('progress-dot-0');
    await expect(firstDot).toHaveCSS('background-color', 'rgb(163, 184, 153)'); // $successLight
  });

  test('shows MCQ screen with question and options', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate through 4 info screens to reach the first MCQ (screen index 4)
    await advanceToFirstMcq(page);

    // Now on the MCQ screen
    await expect(page.getByTestId('mcq-question')).toBeVisible();
    await expect(page.getByTestId('mcq-check-button')).toBeVisible();
    await expect(page.getByTestId('option-a')).toBeVisible();
  });

  test('shows feedback on MCQ answer and colors progress dot', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to the first MCQ (4 info screens)
    await advanceToFirstMcq(page);

    // Answer correctly (option-b is correct per seed data)
    await page.getByTestId('option-b').click();
    await page.getByTestId('mcq-check-button').click();

    // Should show success feedback
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
    await expect(page.getByTestId('feedback-continue-button')).toBeVisible();

    // Verify correct-answer feedback content (from seed: screen 4 correctFeedback)
    await expect(page.getByText(/leverage sits on the receiving end/i)).toBeVisible();

    // Previous info screens should already be green (completed)
    await expect(page.getByTestId('progress-dot-0')).toHaveCSS(
      'background-color',
      'rgb(163, 184, 153)'
    ); // $successLight
    await expect(page.getByTestId('progress-dot-2')).toHaveCSS(
      'background-color',
      'rgb(163, 184, 153)'
    ); // $successLight
  });

  test('shows red dot for incorrect MCQ answer', async ({ page }) => {
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to the first MCQ (4 info screens)
    await advanceToFirstMcq(page);

    // Answer incorrectly (option-a is incorrect per seed data)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();

    // Should show error feedback
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();

    // Verify incorrect-answer feedback content (from seed: screen 4 option-a feedback)
    await expect(page.getByText(/supply was never the problem/i)).toBeVisible();

    // Previous info screens should already be green (completed)
    await expect(page.getByTestId('progress-dot-0')).toHaveCSS(
      'background-color',
      'rgb(163, 184, 153)'
    ); // $successLight
    await expect(page.getByTestId('progress-dot-2')).toHaveCSS(
      'background-color',
      'rgb(163, 184, 153)'
    ); // $successLight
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
