import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';
const TOPIC_ID = '00000000-0000-0000-0000-000000000401';

const TOPICS = [
  {
    id: TOPIC_ID,
    name: 'Bids for Connection',
    description: 'How small bids carry connection.',
    order: 1,
    section_id: SECTION_ID,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const LESSONS = [
  {
    id: '00000000-0000-0000-0000-000000000301',
    topic_id: TOPIC_ID,
    name: 'When Nothing Means Something',
    lesson_type: 'theory',
    order: 1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000302',
    topic_id: TOPIC_ID,
    name: 'Turning Toward Bids',
    lesson_type: 'practice',
    order: 2,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

/**
 * First-Time Dashboard Tests
 *
 * Verifies that first-time users (no completed lessons) see the welcome variant
 * of the dashboard with appropriate messaging and empty states.
 */
test.describe('First-Time Dashboard', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  const mockFirstTimeUser = async (page: Page) => {
    // Mock sections
    await page.route('**/rest/v1/sections**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
      });
    });

    // Mock topics (required for topic hierarchy)
    await page.route('**/rest/v1/topics**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(TOPICS),
      });
    });

    // Mock lessons
    await page.route('**/rest/v1/lessons**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(LESSONS),
      });
    });

    // Mock empty lesson progress (for analytics, not used for first-time detection)
    await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Mock empty course progress - NO entry means first-time user
    // (entry is created on first lesson completion)
    await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]), // Empty = first-time user
      });
    });

    // Mock empty practice (first-time user has no practice items)
    await page.route('**/rest/v1/user_practice**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Daily practice was replaced by quests; first-time user has none.
    await page.route('**/rest/v1/user_quests**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Mock streak with 0 days
    await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ current_streak: 0, active_days: 0 }]),
      });
    });
  };

  test('displays "First Lesson" label for first-time users', async ({ page }) => {
    await mockFirstTimeUser(page);
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await expect(heroCard).toContainText('First Lesson');
  });

  test('displays quests empty state for first-time users', async ({ page }) => {
    await mockFirstTimeUser(page);
    await page.route('**/rest/v1/user_quests**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });
    await page.goto('/');

    const emptyState = page.getByTestId('dashboard-quests-empty');
    await expect(emptyState).toBeVisible({ timeout: 10000 });
    await expect(emptyState).toContainText('Nothing in motion yet');
  });

  test('shows add quest button for first-time users', async ({ page }) => {
    await mockFirstTimeUser(page);
    await page.goto('/');

    // The Add button is always available (no first-time hiding in the quests UX).
    await expect(page.getByTestId('dashboard-hero-card')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('add-quest-button')).toBeVisible();
  });

  test('displays Day 1 for first-time users', async ({ page }) => {
    await mockFirstTimeUser(page);
    await page.goto('/');

    const footer = page.getByTestId('dashboard-footer');
    await expect(footer).toBeVisible({ timeout: 10000 });
    await expect(footer).toContainText('Day 1');
  });
});

// Returning user tests - user has completed at least one lesson (has user_course_progress entry)
test.describe('Returning User Without Practice', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  const mockReturningUserNoPractice = async (page: Page) => {
    // Mock sections
    await page.route('**/rest/v1/sections**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
      });
    });

    // Mock topics (required for topic hierarchy)
    await page.route('**/rest/v1/topics**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(TOPICS),
      });
    });

    // Mock lessons
    await page.route('**/rest/v1/lessons**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(LESSONS),
      });
    });

    // Mock lesson progress (for analytics, not used for first-time detection)
    await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            lesson_id: LESSONS[0].id,
            is_completed: true,
            completed_at: '2025-12-01T10:00:00.000Z',
          },
        ]),
      });
    });

    // Mock course progress - having an entry means returning user
    // current_lesson_id points to the next lesson to complete
    await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ current_lesson_id: LESSONS[1].id, completed_at: null }]),
      });
    });

    // Mock empty practice (returning user with no practice yet)
    await page.route('**/rest/v1/user_practice**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Daily practice was replaced by quests; returning user has none active.
    await page.route('**/rest/v1/user_quests**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([]),
      });
    });

    // Mock streak
    await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ current_streak: 1, active_days: 1 }]),
      });
    });
  };

  test('displays "Continue Learning" for returning users', async ({ page }) => {
    await mockReturningUserNoPractice(page);
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await expect(heroCard).toBeVisible({ timeout: 10000 });
    await expect(heroCard).toContainText('Continue Learning');
  });

  test('displays quests empty state for returning users without active quests', async ({
    page,
  }) => {
    await mockReturningUserNoPractice(page);
    await page.route('**/rest/v1/user_quests**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });
    await page.goto('/');

    const emptyState = page.getByTestId('dashboard-quests-empty');
    await expect(emptyState).toBeVisible({ timeout: 10000 });
    await expect(emptyState).toContainText('Nothing in motion yet');
  });

  test('shows add quest button for returning users', async ({ page }) => {
    await mockReturningUserNoPractice(page);
    await page.goto('/');

    await expect(page.getByTestId('dashboard-hero-card')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('add-quest-button')).toBeVisible();
  });
});
