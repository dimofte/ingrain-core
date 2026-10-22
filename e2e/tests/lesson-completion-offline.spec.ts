import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * Offline-first lesson completion (Constitution Principle III).
 *
 * Verifies that finishing a lesson sends the `complete_lesson` RPC when online, and
 * — crucially — that completing while offline does NOT lose the write: the mutation is
 * paused/queued and is sent once connectivity returns.
 *
 * Drives the real seeded primer "Bids for Connection — The Hidden Language"
 * (5 info screens; seeded as lesson_type 'theory'), while mocking the course-structure + progress endpoints so the list
 * has a deterministic state.
 */

const hasStorageState = fs.existsSync('.auth/storageState.json');

const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';
const SECTION_ID = 'd1664e1a-e545-52ff-9c0c-9742740c1a95';
const TOPIC_ID = '11111111-1111-1111-1111-111111111111';
// Real seeded lesson (has screens); LESSON_2 only needs to exist as the "next" lesson.
const LESSON_1 = '13394d17-7c1a-5299-a837-861c3f7e209e';
const LESSON_2 = '9d5bf58d-65d0-55f8-a474-3bb611de7595';

/** Screen plan for the seeded lesson: info paragraph counts, with MCQ correct options. */
const COMPLETION_PLAN: Array<
  { type: 'info'; paragraphs: number } | { type: 'mcq'; correct: string }
> = [
  { type: 'info', paragraphs: 2 },
  { type: 'info', paragraphs: 3 },
  { type: 'info', paragraphs: 2 },
  { type: 'info', paragraphs: 3 },
  { type: 'info', paragraphs: 3 },
];

const LAST_STEP = COMPLETION_PLAN[COMPLETION_PLAN.length - 1];
// The final screen is info; its continue triggers finishLesson().
const LAST_INFO_PARAGRAPHS = LAST_STEP.type === 'info' ? LAST_STEP.paragraphs : 1;

type MockState = { completed: boolean; rpcCount: number };

async function mockApis(page: Page, state: MockState) {
  const json = (body: unknown) => ({
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  await page.route('**/rest/v1/sections**', (route: Route) =>
    route.fulfill(
      json([
        {
          id: SECTION_ID,
          section_order: 1,
          course_id: COURSE_ID,
          name: 'Section 1',
          description: '',
          created_at: '2025-01-01T00:00:00.000Z',
        },
      ])
    )
  );

  await page.route('**/rest/v1/topics**', (route: Route) =>
    route.fulfill(
      json([
        {
          id: TOPIC_ID,
          section_id: SECTION_ID,
          order: 1,
          name: 'Topic 1',
          description: '',
          created_at: '2025-01-01T00:00:00.000Z',
        },
      ])
    )
  );

  await page.route('**/rest/v1/lessons**', (route: Route) =>
    route.fulfill(
      json([
        {
          id: LESSON_1,
          topic_id: TOPIC_ID,
          order: 1,
          name: 'Bids for Connection — The Hidden Language',
          lesson_type: 'theory',
          created_at: '2025-01-01T00:00:00.000Z',
        },
        {
          id: LESSON_2,
          topic_id: TOPIC_ID,
          order: 2,
          name: 'Next Lesson',
          lesson_type: 'theory',
          created_at: '2025-01-01T00:00:00.000Z',
        },
      ])
    )
  );

  // Progress is stateful: advances to LESSON_2 only after the RPC has run.
  await page.route('**/rest/v1/user_course_progress**', (route: Route) =>
    route.fulfill(
      json(
        state.completed
          ? [
              {
                current_lesson_id: LESSON_2,
                current_topic_id: TOPIC_ID,
                current_section_id: SECTION_ID,
                completed_at: null,
              },
            ]
          : []
      )
    )
  );

  await page.route('**/rest/v1/user_lesson_progress**', (route: Route) => route.fulfill(json([])));
  await page.route('**/rest/v1/user_streaks**', (route: Route) => route.fulfill(json([])));
  await page.route('**/rest/v1/user_practice**', (route: Route) => route.fulfill(json([])));

  await page.route('**/rest/v1/rpc/complete_lesson', (route: Route) => {
    state.rpcCount += 1;
    state.completed = true;
    route.fulfill({ status: 204, headers: { 'Content-Type': 'application/json' }, body: '' });
  });
}

/** Reveal every paragraph on the current info screen, then continue. */
async function completeInfoScreen(page: Page, paragraphs: number) {
  for (let i = 1; i < paragraphs; i++) {
    await page.getByTestId('info-screen-pressable').click();
    await expect(page.getByTestId(`info-paragraph-${i}`)).toHaveCSS('opacity', '1');
  }
  await expect(page.getByTestId('info-continue-button')).toBeEnabled();
  await page.getByTestId('info-continue-button').click();
}

/** Answer the current MCQ correctly and continue. */
async function completeMcqScreen(page: Page, correct: string) {
  await page.getByTestId(`option-${correct}`).click();
  await page.getByTestId('mcq-check-button').click();
  await expect(page.getByTestId('feedback-continue-button')).toBeVisible();
  await page.getByTestId('feedback-continue-button').click();
}

/** Drive all screens except the final continue (which triggers completion). */
async function completeAllButLast(page: Page) {
  for (let i = 0; i < COMPLETION_PLAN.length - 1; i++) {
    const step = COMPLETION_PLAN[i];
    if (step.type === 'info') {
      await completeInfoScreen(page, step.paragraphs);
    } else {
      await completeMcqScreen(page, step.correct);
    }
  }
}

test.describe('Offline-first lesson completion', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('sends the complete_lesson RPC when finishing online', async ({ page }) => {
    const state: MockState = { completed: false, rpcCount: 0 };
    await mockApis(page, state);

    await page.goto(`/lessons/${LESSON_1}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 20000 });

    await completeAllButLast(page);

    const rpcRequest = page.waitForRequest((req) => req.url().includes('/rpc/complete_lesson'));
    // Final info screen — its continue triggers finishLesson().
    await completeInfoScreen(page, LAST_INFO_PARAGRAPHS);

    await rpcRequest;
    // Post-lesson sheet appears; "Continue learning" returns to the lesson list.
    await page.getByTestId('lesson-complete-continue').click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => state.rpcCount).toBe(1);
  });

  test('queues completion while offline and sends it on reconnect', async ({ page }) => {
    const state: MockState = { completed: false, rpcCount: 0 };
    await mockApis(page, state);

    await page.goto(`/lessons/${LESSON_1}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 20000 });

    await completeAllButLast(page);

    // Go offline, THEN finish — the mutation must be paused, not lost.
    await page.context().setOffline(true);
    await completeInfoScreen(page, LAST_INFO_PARAGRAPHS);

    // Post-lesson sheet appears (quest-count fetch fails offline → neutral copy);
    // "Continue learning" returns to the lesson list.
    await page.getByTestId('lesson-complete-continue').click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(1500);
    expect(state.rpcCount).toBe(0);

    // Reconnect — the paused completion should resume and reach the server.
    const rpcRequest = page.waitForRequest((req) => req.url().includes('/rpc/complete_lesson'));
    await page.context().setOffline(false);
    await rpcRequest;
    await expect.poll(() => state.rpcCount).toBe(1);
  });
});
