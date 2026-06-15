import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 1 › Topic 1 (same as lesson-exit spec).
const THEORY_LESSON_ID = 'c5285ab7-e1a6-506a-9e93-a4cc07752b1e';
const SECTION_ID = 'd1664e1a-e545-52ff-9c0c-9742740c1a95';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'When Nothing Means Something',
    description: 'How small, everyday bids shape connection.',
    lesson_order: 1,
  },
];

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
}

/** Mock the user profile row so can_report is deterministic. */
async function mockProfile(page: Page, canReport: boolean) {
  await page.route('**/rest/v1/users**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      // useUserProfile uses .single() -> expects a single object, not an array.
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ can_report: canReport }),
    });
  });
}

test.describe('Lesson screen feedback', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('flag button is visible and opens the feedback sheet', async ({ page }) => {
    await mockProfile(page, true);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await expect(page.getByTestId('lesson-flag-button')).toBeVisible();
    await page.getByTestId('lesson-flag-button').click();

    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await expect(page.getByTestId('feedback-sheet-title')).toHaveText('Report a problem');
  });

  test('send is gated until a category is chosen, then submits the report', async ({ page }) => {
    await mockProfile(page, true);

    let feedbackBody: Record<string, unknown> | null = null;
    await page.route('**/rest/v1/screen_feedback**', async (route: Route) => {
      feedbackBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();

    // No category selected yet -> send is disabled.
    await expect(page.getByTestId('feedback-send-button')).toBeDisabled();
    expect(feedbackBody).toBeNull();

    // Select a category -> send becomes enabled, then send.
    await page.getByTestId('feedback-category-confusing').click();
    await expect(page.getByTestId('feedback-send-button')).toBeEnabled();
    await page.getByTestId('feedback-send-button').click();

    // The report is submitted with the right payload...
    await expect.poll(() => feedbackBody, { timeout: 5000 }).not.toBeNull();
    expect(feedbackBody!.category).toBe('confusing');
    expect(feedbackBody!.lesson_id).toBe(THEORY_LESSON_ID);
    expect(typeof feedbackBody!.screen_id).toBe('string');

    // ...and the sheet auto-closes after the thank-you.
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0, { timeout: 5000 });
  });

  test('"Other" requires a comment before send is enabled', async ({ page }) => {
    await mockProfile(page, true);

    let feedbackBody: Record<string, unknown> | null = null;
    await page.route('**/rest/v1/screen_feedback**', async (route: Route) => {
      feedbackBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('lesson-flag-button').click();
    await page.getByTestId('feedback-category-other').click();

    // Other + empty comment -> send stays disabled.
    await expect(page.getByTestId('feedback-send-button')).toBeDisabled();
    expect(feedbackBody).toBeNull();

    // Add a comment -> send enables and works, including the comment.
    await page.getByTestId('feedback-comment-input').fill('The wording is unclear');
    await expect(page.getByTestId('feedback-send-button')).toBeEnabled();
    await page.getByTestId('feedback-send-button').click();

    await expect.poll(() => feedbackBody, { timeout: 5000 }).not.toBeNull();
    expect(feedbackBody!.category).toBe('other');
    expect(feedbackBody!.comment).toBe('The wording is unclear');
  });

  test('close button and backdrop both dismiss without submitting', async ({ page }) => {
    await mockProfile(page, true);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Close via the X.
    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await page.getByTestId('feedback-close-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0);

    // Close via the backdrop.
    await page.getByTestId('lesson-flag-button').click();
    await expect(page.getByTestId('feedback-report-sheet')).toBeVisible();
    await page.getByTestId('feedback-sheet-overlay').click();
    await expect(page.getByTestId('feedback-report-sheet')).toHaveCount(0);
  });

  test('flag button is hidden when can_report is false', async ({ page }) => {
    await mockProfile(page, false);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await expect(page.getByTestId('lesson-flag-button')).toHaveCount(0);
  });
});
