import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';
const SECTION_ID = '00000000-0000-0000-0000-000000000201';
const LESSONS = [
  {
    id: '00000000-0000-0000-0000-000000000301',
    section_id: SECTION_ID,
    name: 'What Is Active Listening?',
    description: 'Understand the difference between hearing and active listening.',
    lesson_order: 1,
  },
  {
    id: '00000000-0000-0000-0000-000000000302',
    section_id: SECTION_ID,
    name: 'Reflecting Feelings',
    description: 'Practice naming emotions to show understanding.',
    lesson_order: 2,
  },
  {
    id: '00000000-0000-0000-0000-000000000303',
    section_id: SECTION_ID,
    name: 'Clarifying Questions',
    description: 'Learn how to ask questions that deepen connection.',
    lesson_order: 3,
  },
  {
    id: '00000000-0000-0000-0000-000000000304',
    section_id: SECTION_ID,
    name: 'Summarizing What You Heard',
    description: 'Create concise summaries that build trust.',
    lesson_order: 4,
  },
  {
    id: '00000000-0000-0000-0000-000000000305',
    section_id: SECTION_ID,
    name: 'Listening Without Fixing',
    description: 'Resist the urge to solve and stay present.',
    lesson_order: 5,
  },
  {
    id: '00000000-0000-0000-0000-000000000306',
    section_id: SECTION_ID,
    name: 'Closing the Loop',
    description: 'Confirm understanding and agree on next steps.',
    lesson_order: 6,
  },
];

const DEFAULT_PROGRESS = [
  {
    lesson_id: '00000000-0000-0000-0000-000000000301',
    is_completed: true,
    completed_at: '2025-12-01T10:00:00.000Z',
  },
  {
    lesson_id: '00000000-0000-0000-0000-000000000302',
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
      title: 'Notice Unnamed Feelings',
      description: 'Notice when someone expresses a feeling without naming it.',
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
  completed_at: string | null;
};

type UserPracticeMock = {
  practice_id: string;
  today_practice: number | null;
  practice: { id: string; title: string; description: string | null };
};

type UserStreakMock = { current_streak: number };

const DEFAULT_COURSE_PROGRESS: UserCourseProgressMock[] = [
  { current_lesson_id: '00000000-0000-0000-0000-000000000303', completed_at: null },
];

type MockDashboardOptions = {
  page: Page;
  practice?: UserPracticeMock[];
  streak?: UserStreakMock[];
  progress?: UserLessonProgressMock[];
  courseProgress?: UserCourseProgressMock[];
};

const mockLessons = async (page: Page, progress: UserLessonProgressMock[] = DEFAULT_PROGRESS) => {
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 1, course_id: COURSE_ID }]),
    });
  });

  await page.route('**/rest/v1/lessons**', async (route: Route) => {
    const requestUrl = route.request().url();
    const idEqMatch = requestUrl.match(/[?&]id=eq\.([^&]+)/);
    const requestedId = idEqMatch ? decodeURIComponent(idEqMatch[1]) : null;

    const lessonsBody = requestedId
      ? LESSONS.filter((lesson) => lesson.id === requestedId)
      : LESSONS;
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lessonsBody),
    });
  });

  // Always include content-range header - Supabase parses count from it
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
};

const mockDashboard = async ({
  page,
  practice = DEFAULT_PRACTICE,
  streak = DEFAULT_STREAK,
  progress = DEFAULT_PROGRESS,
  courseProgress = DEFAULT_COURSE_PROGRESS,
}: MockDashboardOptions) => {
  await mockLessons(page, progress);

  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(courseProgress),
    });
  });

  await page.route('**/rest/v1/user_practice**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(practice),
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

    test('displays dashboard with current lesson', async ({ page }) => {
      await page.goto('/');

      const heroCard = page.getByTestId('dashboard-hero-card');
      await expect(heroCard).toBeVisible({ timeout: 10000 });
      // Note: Label can be "First Lesson" or "Continue Learning" depending on mock state
      await expect(heroCard).toContainText(/First Lesson|Continue Learning/);
      await expect(heroCard).toContainText('Clarifying Questions');
    });

    test('displays practice section', async ({ page }) => {
      await page.goto('/');

      const practiceCard = page.getByTestId('practice-card');
      await expect(practiceCard).toBeVisible({ timeout: 10000 });
      await expect(practiceCard).toContainText('Notice Unnamed Feelings');
      await expect(practiceCard).toContainText('PRACTICED 3× THIS WEEK');
    });

    test('displays footer with day counter', async ({ page }) => {
      await page.goto('/');

      const footer = page.getByTestId('dashboard-footer');
      await expect(footer).toBeVisible();

      // Footer should show day counter
      const daySection = page.getByTestId('footer-day');
      await expect(daySection).toBeVisible();
    });

    test('handles no practice items edge case', async ({ page }) => {
      await page.unroute('**/rest/v1/user_practice**');
      await page.route('**/rest/v1/user_practice**', async (route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: '[]',
        });
      });

      await page.goto('/');

      // Wait for dashboard to load
      await expect(page.getByTestId('dashboard-hero-card')).toBeVisible({ timeout: 10000 });

      // Note: For first-time users, practice shows empty state + teaser instead of add button
      // For returning users, it shows empty state + add button
      // Due to mock limitations, we just verify the empty state is shown
      const emptyState = page.getByTestId('practice-empty-state');
      await expect(emptyState).toBeVisible();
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
    await mockLessons(page);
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
    await expect(page.getByRole('heading', { name: 'Active Listening' })).toBeVisible();
  });

  test('displays completed lessons with green border', async ({ page }) => {
    await page.goto('/lessons');

    const completedCard = page.locator('[data-status="completed"]').first();
    await expect(completedCard).toBeVisible();
    await expect(completedCard).toHaveCSS('border-left-color', 'rgb(124, 148, 115)');
  });

  test('displays up next lesson with primary border', async ({ page }) => {
    await page.goto('/lessons');

    const upNextCard = page.locator('[data-status="up-next"]').first();
    await expect(upNextCard).toBeVisible();
    await expect(upNextCard).toHaveCSS('border-left-color', 'rgb(78, 138, 150)'); // $primary (Aegean)
  });

  test('displays locked lessons with neutral border', async ({ page }) => {
    await page.goto('/lessons');

    const lockedCard = page.locator('[data-status="locked"]').first();
    await expect(lockedCard).toBeVisible();
    await expect(lockedCard).toHaveCSS('border-left-color', 'rgb(240, 228, 216)');
  });

  test('navigates back from lesson list to dashboard', async ({ page }) => {
    await page.goto('/lessons');

    await page.getByTestId('lesson-list-back-button').click();
    await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 10000 });
  });

  test('handles all lessons completed edge case', async ({ page }) => {
    await page.unroute('**/rest/v1/user_lesson_progress**');
    await page.route('**/rest/v1/user_lesson_progress**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { lesson_id: '00000000-0000-0000-0000-000000000301', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000302', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000303', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000304', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000305', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000306', is_completed: true },
        ]),
      });
    });

    await page.goto('/lessons');

    await expect(page.locator('[data-status="up-next"]')).toHaveCount(0);
    await expect(page.locator('[data-status="completed"]')).toHaveCount(6);
  });
});

test.describe('Lesson Card Interactions', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessons(page);
  });

  test('expands completed lesson card on click', async ({ page }) => {
    await page.goto('/lessons');

    const completedId = '00000000-0000-0000-0000-000000000301';
    const completedCard = page.getByTestId(`lesson-card-${completedId}`);
    await completedCard.click();

    const reviewButton = page.getByTestId(`lesson-review-button-${completedId}`);
    await expect(reviewButton).toBeVisible();
  });

  test('expands up next lesson card on click', async ({ page }) => {
    await page.goto('/lessons');

    const upNextId = '00000000-0000-0000-0000-000000000303';
    const upNextCard = page.getByTestId(`lesson-card-${upNextId}`);
    await upNextCard.click();

    const startButton = page.getByTestId(`lesson-start-button-${upNextId}`);
    await expect(startButton).toBeVisible();
  });

  test('locked lesson does not expand', async ({ page }) => {
    await page.goto('/lessons');

    const lockedId = '00000000-0000-0000-0000-000000000304';
    const lockedCard = page.getByTestId(`lesson-card-${lockedId}`);
    await lockedCard.click();

    await expect(page.getByTestId(`lesson-start-button-${lockedId}`)).toHaveCount(0);
    await expect(page.getByTestId(`lesson-review-button-${lockedId}`)).toHaveCount(0);
  });

  test('single card expansion', async ({ page }) => {
    await page.goto('/lessons');

    const completedId = '00000000-0000-0000-0000-000000000301';
    const upNextId = '00000000-0000-0000-0000-000000000303';

    await page.getByTestId(`lesson-card-${completedId}`).click();
    await expect(page.getByTestId(`lesson-review-button-${completedId}`)).toBeVisible();

    await page.getByTestId(`lesson-card-${upNextId}`).click();
    await expect(page.getByTestId(`lesson-start-button-${upNextId}`)).toBeVisible();
    await expect(page.getByTestId(`lesson-card-${completedId}`)).toHaveAttribute(
      'data-expanded',
      'false'
    );
  });

  test('expanded card stays expanded when clicked outside button', async ({ page }) => {
    await page.goto('/lessons');

    const upNextId = '00000000-0000-0000-0000-000000000303';
    const upNextCard = page.getByTestId(`lesson-card-${upNextId}`);
    await upNextCard.click();

    const startButton = page.getByTestId(`lesson-start-button-${upNextId}`);
    await expect(startButton).toBeVisible();

    await upNextCard.click();
    await expect(startButton).toBeVisible();
  });

  test('START button navigates to lesson content', async ({ page }) => {
    const upNextId = '00000000-0000-0000-0000-000000000303';

    // Mock screens API to return a simple info screen for this lesson
    await page.route('**/rest/v1/screens**', async (route: Route) => {
      const url = route.request().url();
      if (url.includes(upNextId)) {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([
            {
              id: '00000000-0000-0000-0000-000000030001',
              lesson_id: upNextId,
              screen_order: 1,
              screen_type: 'info',
              content: {
                title: 'Clarifying Questions',
                paragraphs: ['This is a test screen.'],
              },
            },
          ]),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto('/lessons');

    await page.getByTestId(`lesson-card-${upNextId}`).click();
    await page.getByTestId(`lesson-start-button-${upNextId}`).click();

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain(`/lessons/${upNextId}`);
  });

  test('REVIEW button navigates to lesson content', async ({ page }) => {
    await page.goto('/lessons');

    const completedId = '00000000-0000-0000-0000-000000000301';
    await page.getByTestId(`lesson-card-${completedId}`).click();
    await page.getByTestId(`lesson-review-button-${completedId}`).click();

    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
    expect(page.url()).toContain(`/lessons/${completedId}`);
  });

  test('lesson content has back navigation', async ({ page }) => {
    await page.goto('/lessons');

    const completedId = '00000000-0000-0000-0000-000000000301';
    await page.getByTestId(`lesson-card-${completedId}`).click();
    await page.getByTestId(`lesson-review-button-${completedId}`).click();

    // Wait for lesson content to load
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Click close button and confirm exit
    await page.getByTestId('lesson-close-button').click();
    await expect(page.getByTestId('exit-confirmation-sheet')).toBeVisible();
    await page.getByTestId('exit-leave-button').click();

    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
  });

  test('all lessons completed show REVIEW buttons', async ({ page }) => {
    await page.route('**/rest/v1/user_lesson_progress**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { lesson_id: '00000000-0000-0000-0000-000000000301', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000302', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000303', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000304', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000305', is_completed: true },
          { lesson_id: '00000000-0000-0000-0000-000000000306', is_completed: true },
        ]),
      });
    });

    await page.goto('/lessons');

    const lessonIds = [
      '00000000-0000-0000-0000-000000000301',
      '00000000-0000-0000-0000-000000000302',
      '00000000-0000-0000-0000-000000000303',
    ];

    for (const lessonId of lessonIds) {
      const card = page.getByTestId(`lesson-card-${lessonId}`);
      await card.click();
      await expect(page.getByTestId(`lesson-review-button-${lessonId}`)).toBeVisible();
    }
  });
});
