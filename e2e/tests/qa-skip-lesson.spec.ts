import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 1 › Topic 1 (same fixture as lesson-feedback).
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

/** Mock the user profile row so qa_mode is deterministic. */
async function mockProfile(page: Page, qaMode: boolean) {
  await page.route('**/rest/v1/users**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      // useUserProfile uses .maybeSingle() -> expects a single object, not an array.
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ can_report: false, qa_mode: qaMode }),
    });
  });
}

test.describe('QA skip-lesson control', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
  });

  test('is hidden when qa_mode is false', async ({ page }) => {
    await mockProfile(page, false);
    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // The lesson is interactive (the normal footer button is there)...
    await expect(page.getByTestId('info-continue-button')).toBeVisible();
    // ...but the QA control is not.
    await expect(page.getByTestId('qa-skip-lesson-button')).toHaveCount(0);
  });

  test('completes the whole lesson in one tap when qa_mode is true', async ({ page }) => {
    await mockProfile(page, true);

    let completeCalls = 0;
    await page.route('**/rest/v1/rpc/complete_lesson', async (route: Route) => {
      completeCalls += 1;
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: 'null',
      });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('qa-skip-lesson-button').click();

    await expect(page.getByTestId('lesson-complete-sheet')).toBeVisible({ timeout: 10000 });
    expect(completeCalls).toBe(1);
  });
});
