import { expect, test, type Page, type Route } from '@playwright/test';

// Houseplant Basics › Light and Water › Finding the Light.
const THEORY_LESSON_ID = '965b645e-c154-5bb3-9144-a9996a92e8a8';
const SECTION_ID = '45c28954-23dd-507e-83e4-89d44a52f64e';
const COURSE_ID = '92bac5fc-a126-52cb-bdc3-5a71b8b1205d';

const LESSONS = [
  {
    id: THEORY_LESSON_ID,
    section_id: SECTION_ID,
    name: 'Reading a Window',
    description: 'What a window tells you about light.',
    lesson_order: 1,
  },
];

async function mockLessonApis(page: Page) {
  await page.route('**/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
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
}

/** Mock the user profile row so qa_mode is deterministic. */
async function mockProfile(page: Page, qaMode: boolean) {
  await page.route('**/v1/me', async (route: Route) => {
    await route.fulfill({
      status: 200,
      // GET /v1/me returns a single object, not an array.
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qa_mode: qaMode }),
    });
  });
}

test.describe('QA skip-lesson control', () => {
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
    await page.route('**/v1/me/lessons/*/complete', async (route: Route) => {
      completeCalls += 1;
      await route.fulfill({ status: 204 });
    });

    await page.goto(`/lessons/${THEORY_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    await page.getByTestId('qa-skip-lesson-button').click();

    await expect(page.getByTestId('lesson-complete-sheet')).toBeVisible({ timeout: 10000 });
    expect(completeCalls).toBe(1);
  });
});
