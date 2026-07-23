import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';
import { SETTINGS_STORAGE_KEY } from '../../src/lib/storageKeys';

const hasStorageState = fs.existsSync('.auth/storageState.json');

const COURSE_ID = '00000000-0000-0000-0000-000000000101';
const SECTION_1 = '00000000-0000-0000-0000-000000000201';
const SECTION_2 = '00000000-0000-0000-0000-000000000202';
const TOPIC_1 = '00000000-0000-0000-0000-000000000401';
const TOPIC_2 = '00000000-0000-0000-0000-000000000402';

const TOPIC_1_TEASER = 'How small bids carry connection.';
const TOPIC_2_TEASER = 'What contempt sounds like up close.';
const PROMPT = /Tap to (start|continue) your learning journey\./;

const SECTIONS = [
  { id: SECTION_1, section_order: 1, course_id: COURSE_ID },
  { id: SECTION_2, section_order: 2, course_id: COURSE_ID },
];

const TOPICS = [
  {
    id: TOPIC_1,
    name: 'Bids for Connection',
    description: TOPIC_1_TEASER,
    order: 1,
    section_id: SECTION_1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: TOPIC_2,
    name: 'The Four Horsemen',
    description: TOPIC_2_TEASER,
    order: 1,
    section_id: SECTION_2,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const lesson = (id: string, topicId: string, order: number) => ({
  id,
  topic_id: topicId,
  name: `Lesson ${order}`,
  lesson_type: order === 1 ? 'theory' : 'practice',
  order,
  created_at: '2025-01-01T00:00:00.000Z',
});

const SECTION_1_LESSONS = [
  lesson('00000000-0000-0000-0000-000000000301', TOPIC_1, 1),
  lesson('00000000-0000-0000-0000-000000000302', TOPIC_1, 2),
];
const SECTION_2_LESSONS = [
  lesson('00000000-0000-0000-0000-000000000303', TOPIC_2, 1),
  lesson('00000000-0000-0000-0000-000000000304', TOPIC_2, 2),
];
const LESSONS = [...SECTION_1_LESSONS, ...SECTION_2_LESSONS];

const json = (route: Route, body: unknown) =>
  route.fulfill({
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

/**
 * Mock the dashboard queries. `currentLessonId` drives status computation:
 * every lesson before it counts as complete, so pointing at a section-2 lesson
 * makes section 1 complete.
 */
const mockDashboard = async (page: Page, currentLessonId: string) => {
  // Settings persist per user; start every test from an untouched device.
  await page.addInitScript((key) => window.localStorage.removeItem(key), SETTINGS_STORAGE_KEY);

  await page.route('**/rest/v1/sections**', (route) => json(route, SECTIONS));
  await page.route('**/rest/v1/topics**', (route) => json(route, TOPICS));
  await page.route('**/rest/v1/lessons**', (route) => json(route, LESSONS));
  await page.route('**/rest/v1/user_course_progress**', (route) =>
    json(route, [{ current_lesson_id: currentLessonId, completed_at: null }])
  );
  await page.route('**/rest/v1/user_lesson_progress**', (route) => json(route, []));
  await page.route('**/rest/v1/user_practice**', (route) => json(route, []));
  await page.route('**/rest/v1/user_quests**', (route) => json(route, []));
  await page.route('**/rest/v1/quests**', (route) => json(route, []));
  await page.route('**/rest/v1/user_streaks**', (route) =>
    json(route, [{ current_streak: 1, active_days: 1 }])
  );
};

/**
 * Dashboard Hero Teaser Tests
 *
 * The hero shows the topic teaser only once the user has engaged with it —
 * either by tapping it (device-local flag) or by finishing the first section.
 * Everyone else keeps the "tap to start/continue" prompt.
 */
test.describe('Dashboard Hero Teaser', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('shows the prompt, not the teaser, for an unengaged user', async ({ page }) => {
    await mockDashboard(page, SECTION_1_LESSONS[1].id);
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await expect(heroCard).toContainText('Bids for Connection');
    await expect(heroCard).toContainText(PROMPT);
    await expect(heroCard).not.toContainText(TOPIC_1_TEASER);
  });

  test('shows the teaser after the user has tapped the hero once', async ({ page }) => {
    await mockDashboard(page, SECTION_1_LESSONS[1].id);
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await heroCard.click();

    // Tapping navigates to the lesson list; come back to the dashboard.
    await page.goBack();

    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await expect(heroCard).toContainText(TOPIC_1_TEASER);
    await expect(heroCard).not.toContainText(PROMPT);
  });

  test('shows the teaser to a user who completed the first section, without tapping', async ({
    page,
  }) => {
    await mockDashboard(page, SECTION_2_LESSONS[0].id);
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await expect(heroCard).toContainText('The Four Horsemen');
    await expect(heroCard).toContainText(TOPIC_2_TEASER);
    await expect(heroCard).not.toContainText(PROMPT);
  });
});
