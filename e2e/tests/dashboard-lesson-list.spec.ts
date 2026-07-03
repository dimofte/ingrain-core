import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';

// Sections
const SECTION_1 = '00000000-0000-0000-0000-000000000201';
const SECTION_2 = '00000000-0000-0000-0000-000000000202';

// Topics
const TOPIC_1 = '00000000-0000-0000-0000-000000000401'; // Bids for Connection
const TOPIC_2 = '00000000-0000-0000-0000-000000000402'; // The Four Horsemen
const TOPIC_3 = '00000000-0000-0000-0000-000000000403'; // The Negative Cycle

// Lessons
const LESSON_1 = '00000000-0000-0000-0000-000000000301';
const LESSON_2 = '00000000-0000-0000-0000-000000000302';
const LESSON_3 = '00000000-0000-0000-0000-000000000303';
const LESSON_4 = '00000000-0000-0000-0000-000000000304';
const LESSON_5 = '00000000-0000-0000-0000-000000000305';
const LESSON_6 = '00000000-0000-0000-0000-000000000306';

const DEFAULT_PROGRESS = [
  {
    lesson_id: LESSON_1,
    is_completed: true,
    completed_at: '2025-12-01T10:00:00.000Z',
  },
  {
    lesson_id: LESSON_2,
    is_completed: true,
    completed_at: '2025-12-02T10:00:00.000Z',
  },
];

const DEFAULT_PRACTICE = [
  {
    practice_id: '00000000-0000-0000-0000-000000000501',
    today_practice: 3,
    practice: {
      id: '00000000-0000-0000-0000-000000000501',
      title: 'Catch a Bid',
      description: 'Notice one small bid for connection and turn toward it.',
    },
  },
];

const DEFAULT_STREAK = [{ current_streak: 7 }];

type UserLessonProgressMock = {
  lesson_id: string;
  is_completed: boolean | null;
  completed_at: string | null;
};

type UserCourseProgressMock = {
  current_lesson_id: string | null;
  current_topic_id: string | null;
  completed_at: string | null;
};

type UserPracticeMock = {
  practice_id: string;
  today_practice: number | null;
  practice: { id: string; title: string; description: string | null };
};

type UserStreakMock = { current_streak: number };

const DEFAULT_COURSE_PROGRESS: UserCourseProgressMock[] = [
  { current_lesson_id: LESSON_3, current_topic_id: TOPIC_2, completed_at: null },
];

type MockOptions = {
  page: Page;
  practice?: UserPracticeMock[];
  quests?: unknown[];
  streak?: UserStreakMock[];
  progress?: UserLessonProgressMock[];
  courseProgress?: UserCourseProgressMock[];
};

// Mock data
const SECTIONS = [
  {
    id: SECTION_1,
    name: 'What Is Really Going On',
    description: 'The hidden patterns beneath everyday conflict.',
    section_order: 1,
    course_id: COURSE_ID,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: SECTION_2,
    name: 'Why You Lose Your Mind in Fights',
    description: 'What flooding does to you mid-argument.',
    section_order: 2,
    course_id: COURSE_ID,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const TOPICS = [
  {
    id: TOPIC_1,
    name: 'Bids for Connection',
    description: 'How small bids carry connection.',
    order: 1,
    section_id: SECTION_1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: TOPIC_2,
    name: 'The Four Horsemen',
    description: 'The four conflict patterns that predict trouble.',
    order: 2,
    section_id: SECTION_1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: TOPIC_3,
    name: 'The Negative Cycle',
    description: 'How reach-and-retreat loops take hold.',
    order: 1,
    section_id: SECTION_2,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const LESSONS = [
  {
    id: LESSON_1,
    name: 'When Nothing Means Something',
    lesson_type: 'theory',
    order: 1,
    topic_id: TOPIC_1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: LESSON_2,
    name: 'Turning Toward Bids',
    lesson_type: 'practice',
    order: 2,
    topic_id: TOPIC_1,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: LESSON_3,
    name: 'Spotting Criticism',
    lesson_type: 'practice',
    order: 1,
    topic_id: TOPIC_2,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: LESSON_4,
    name: 'Naming the Horsemen',
    lesson_type: 'theory',
    order: 2,
    topic_id: TOPIC_2,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: LESSON_5,
    name: 'Breaking the Loop',
    lesson_type: 'practice',
    order: 1,
    topic_id: TOPIC_3,
    created_at: '2025-01-01T00:00:00.000Z',
  },
  {
    id: LESSON_6,
    name: 'Seeing the Cycle',
    lesson_type: 'theory',
    order: 2,
    topic_id: TOPIC_3,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const mockCourseStructure = async (page: Page) => {
  // Mock sections query
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(SECTIONS),
    });
  });

  // Mock topics query
  await page.route('**/rest/v1/topics**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TOPICS),
    });
  });

  // Mock lessons query
  await page.route('**/rest/v1/lessons**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(LESSONS),
    });
  });
};

const mockDashboard = async ({
  page,
  practice = DEFAULT_PRACTICE,
  quests = [],
  streak = DEFAULT_STREAK,
  progress = DEFAULT_PROGRESS,
  courseProgress = DEFAULT_COURSE_PROGRESS,
}: MockOptions) => {
  // Mock course structure (sections, topics, lessons tables)
  await mockCourseStructure(page);

  // user_course_progress
  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(courseProgress),
    });
  });

  // user_lesson_progress - used for isFirstTimeUser check
  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    const completedCount = progress.filter((p) => p.is_completed).length;
    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'content-range': `*/${completedCount}`,
      },
      body: JSON.stringify(progress),
    });
  });

  await page.route('**/rest/v1/user_practice**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(practice),
    });
  });

  // Daily practice was replaced by quests; the dashboard fetches user_quests
  // (both active and full catalog). Default to none so the section renders its
  // empty state; individual tests override this route when they need quests.
  await page.route('**/rest/v1/user_quests**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(quests),
    });
  });

  await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(streak),
    });
  });
};

test.describe('Dashboard and Lesson List', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.describe('Dashboard Overview', () => {
    test.beforeEach(async ({ page }) => {
      await mockDashboard({ page });
    });

    test('displays dashboard with current topic', async ({ page }) => {
      await page.goto('/');

      const heroCard = page.getByTestId('dashboard-hero-card');
      await expect(heroCard).toBeVisible({ timeout: 10000 });
      // Note: Label can be "First Lesson" or "Continue Learning" depending on mock state
      await expect(heroCard).toContainText(/First Lesson|Continue Learning/);
      // Dashboard now shows topic name, not lesson name (per FR-020)
      await expect(heroCard).toContainText('The Four Horsemen');
    });

    test('displays daily practice (quests) section with add button', async ({ page }) => {
      await page.goto('/');

      const questsSection = page.getByTestId('dashboard-quests');
      await expect(questsSection).toBeVisible({ timeout: 10000 });
      await expect(page.getByTestId('add-quest-button')).toBeVisible();
    });

    test('displays footer with day counter', async ({ page }) => {
      await page.goto('/');

      const footer = page.getByTestId('dashboard-footer');
      await expect(footer).toBeVisible();

      // Footer should show day counter
      const daySection = page.getByTestId('footer-day');
      await expect(daySection).toBeVisible();
    });

    test('shows quests empty state when there are no active quests', async ({ page }) => {
      // No active quests → the section renders its empty state (add button always shown).
      await page.route('**/rest/v1/user_quests**', async (route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: '[]',
        });
      });

      await page.goto('/');
      await expect(page.getByTestId('dashboard-hero-card')).toBeVisible({ timeout: 10000 });
      await expect(page.getByTestId('dashboard-quests-empty')).toBeVisible();
      await expect(page.getByTestId('add-quest-button')).toBeVisible();
    });

    test('hides streak when 0 days', async ({ page }) => {
      await page.unroute('**/rest/v1/user_streaks**');
      await page.route('**/rest/v1/user_streaks**', async (route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: '[{"current_streak":0}]',
        });
      });

      await page.goto('/');

      await expect(page.getByTestId('progress-streak')).toHaveCount(0);
    });
  });
});

test.describe('Lesson List Navigation', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockDashboard({ page });
  });

  test('navigates from dashboard to lesson list', async ({ page }) => {
    await page.goto('/');

    const heroCard = page.getByTestId('dashboard-hero-card');
    await heroCard.click();

    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain('/lessons');
  });

  test('displays lesson list header', async ({ page }) => {
    await page.goto('/lessons');

    const backButton = page.getByTestId('lesson-list-back-button');
    await expect(backButton).toBeVisible();
    // Header shows course name "Couple Foundations"
    const header = page.getByTestId('lesson-list-header');
    await expect(header).toContainText('Couple Foundations');
  });

  // The status colour lives on the card's left accent stripe (a child View), not a
  // CSS border on the row. Assert the stripe's background colour.
  test('displays completed topics with green stripe', async ({ page }) => {
    await page.goto('/lessons');

    // Topic 1 should be completed (both lessons completed)
    const completedTopic = page.locator('[data-status="completed"]').first();
    await expect(completedTopic).toBeVisible();
    const stripe = completedTopic.getByTestId('topic-stripe');
    await expect(stripe).toHaveCSS('background-color', 'rgb(124, 148, 115)'); // $success
  });

  test('displays active topic with primary stripe', async ({ page }) => {
    await page.goto('/lessons');

    // Topic 2 is active (current topic)
    const activeTopic = page.locator('[data-status="active"]').first();
    await expect(activeTopic).toBeVisible();
    const stripe = activeTopic.getByTestId('topic-stripe');
    await expect(stripe).toHaveCSS('background-color', 'rgb(78, 138, 150)'); // $primary (Aegean)
  });

  test('displays locked topics with neutral stripe', async ({ page }) => {
    await page.goto('/lessons');

    // Topic 3 is locked
    const lockedTopic = page.locator('[data-status="locked"]').first();
    await expect(lockedTopic).toBeVisible();
    const stripe = lockedTopic.getByTestId('topic-stripe');
    await expect(stripe).toHaveCSS('background-color', 'rgb(240, 228, 216)'); // $border
  });

  test('navigates back from lesson list to dashboard', async ({ page }) => {
    await page.goto('/lessons');

    await page.getByTestId('lesson-list-back-button').click();
    await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 10000 });
  });

  test('handles all lessons completed edge case', async ({ page }) => {
    // Override user_course_progress to show course as completed
    await page.unroute('**/rest/v1/user_course_progress**');
    await page.route('**/rest/v1/user_course_progress**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            current_lesson_id: LESSON_6,
            current_topic_id: TOPIC_3,
            completed_at: '2025-12-10T10:00:00.000Z', // Course completed
          },
        ]),
      });
    });

    await page.goto('/lessons');

    // No active topics when all completed
    await expect(page.locator('[data-status="active"]')).toHaveCount(0);
    // All 3 topics should be completed
    await expect(page.locator('[data-status="completed"]')).toHaveCount(3);
  });
});

test.describe('Topic Card Interactions', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockDashboard({ page });
  });

  test('active topic card is always expanded', async ({ page }) => {
    await page.goto('/lessons');

    const activeTopic = page.getByTestId(`topic-card-${TOPIC_2}`);
    await expect(activeTopic).toHaveAttribute('data-expanded', 'true');

    // Should show lessons
    await expect(page.getByTestId(`lesson-${LESSON_3}`)).toBeVisible();
    await expect(page.getByTestId(`lesson-${LESSON_4}`)).toBeVisible();
  });

  test('completed topic card can be expanded', async ({ page }) => {
    await page.goto('/lessons');

    const completedTopic = page.getByTestId(`topic-card-${TOPIC_1}`);
    await expect(completedTopic).toHaveAttribute('data-expanded', 'false');

    // Click to expand
    await page.getByTestId(`topic-card-${TOPIC_1}-toggle`).click();

    await expect(completedTopic).toHaveAttribute('data-expanded', 'true');
    await expect(page.getByTestId(`lesson-${LESSON_1}`)).toBeVisible();
    await expect(page.getByTestId(`lesson-${LESSON_2}`)).toBeVisible();
  });

  test('locked topic card does not expand', async ({ page }) => {
    await page.goto('/lessons');

    const lockedTopic = page.getByTestId(`topic-card-${TOPIC_3}`);
    await expect(lockedTopic).toHaveAttribute('data-expanded', 'false');

    // Try to click
    await lockedTopic.click();

    // Should remain collapsed
    await expect(lockedTopic).toHaveAttribute('data-expanded', 'false');
    await expect(page.getByTestId(`lesson-${LESSON_5}`)).not.toBeVisible();
  });

  test('active topic current step starts the current lesson', async ({ page }) => {
    // The magnified "current" step in the active topic's step strip is the
    // start/continue affordance (the old standalone Continue button is gone).
    // Mock screens API
    await page.route('**/rest/v1/screens**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            id: '00000000-0000-0000-0000-000000030001',
            lesson_id: LESSON_3,
            screen_order: 1,
            screen_type: 'info',
            content: {
              title: 'Spotting Criticism',
              paragraphs: ['This is a test screen.'],
            },
          },
        ]),
      });
    });

    await page.goto('/lessons');

    // Click the current step (current lesson) on the active topic
    await page.getByTestId(`lesson-${LESSON_3}-button`).click();

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain(`/lessons/${LESSON_3}`);
  });

  test('lesson button navigates to lesson content', async ({ page }) => {
    // Mock screens API
    await page.route('**/rest/v1/screens**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            id: '00000000-0000-0000-0000-000000030001',
            lesson_id: LESSON_3,
            screen_order: 1,
            screen_type: 'info',
            content: {
              title: 'Spotting Criticism',
              paragraphs: ['This is a test screen.'],
            },
          },
        ]),
      });
    });

    await page.goto('/lessons');

    // Click on a specific lesson button (in active topic)
    await page.getByTestId(`lesson-${LESSON_3}-button`).click();

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain(`/lessons/${LESSON_3}`);
  });
});
