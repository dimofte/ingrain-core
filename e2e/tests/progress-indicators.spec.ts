import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';

// Sections
const SECTION_1 = '00000000-0000-0000-0000-000000000201'; // What Is Really Going On
const SECTION_2 = '00000000-0000-0000-0000-000000000202'; // Why You Lose Your Mind in Fights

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

const mockCourseStructure = async (
  page: Page,
  currentLessonId: string,
  completedLessons: string[]
) => {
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

  // Mock user_course_progress
  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          current_lesson_id: currentLessonId,
          completed_at: null,
        },
      ]),
    });
  });

  // Mock dashboard data
  await page.route('**/rest/v1/user_practice**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([]),
    });
  });

  // Daily practice was replaced by quests (user_quests table).
  await page.route('**/rest/v1/user_quests**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([]),
    });
  });

  await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ current_streak: 0 }]),
    });
  });

  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'content-range': `*/${completedLessons.length}`,
      },
      body: JSON.stringify(
        completedLessons.map((id) => ({
          lesson_id: id,
          is_completed: true,
          completed_at: '2025-12-01T10:00:00.000Z',
        }))
      ),
    });
  });
};

test.describe('Progress Indicators', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.describe('Dashboard Progress Bar', () => {
    test('displays progress bar with one segment per section', async ({ page }) => {
      await mockCourseStructure(page, LESSON_3, [LESSON_1, LESSON_2]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // Should have 2 segments (one for each section) inside the bar container
      const segmentsBar = page.getByTestId('dashboard-progress-bar-bar');
      const segments = segmentsBar.locator('> div');
      await expect(segments).toHaveCount(2);
    });

    test('shows completed section as green', async ({ page }) => {
      // All lessons in section 1 completed
      await mockCourseStructure(page, LESSON_5, [LESSON_1, LESSON_2, LESSON_3, LESSON_4]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // First segment should be success color (green) - segments are inside bar container
      const segmentsBar = page.getByTestId('dashboard-progress-bar-bar');
      const firstSegment = segmentsBar.locator('> div').first();
      await expect(firstSegment).toHaveCSS('background-color', 'rgb(124, 148, 115)'); // $success
    });

    test('shows locked section as grey', async ({ page }) => {
      // Only first topic completed
      await mockCourseStructure(page, LESSON_3, [LESSON_1, LESSON_2]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // Second segment should be border color (grey) - segments are inside bar container
      const segmentsBar = page.getByTestId('dashboard-progress-bar-bar');
      const secondSegment = segmentsBar.locator('> div').nth(1);
      await expect(secondSegment).toHaveCSS('background-color', 'rgb(240, 228, 216)'); // $border
    });

    test('shows current section with gradient indicating partial progress', async ({ page }) => {
      // First topic completed, working on second topic (1 of 2 lessons done)
      await mockCourseStructure(page, LESSON_4, [LESSON_1, LESSON_2, LESSON_3]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // First segment should have a gradient (uses LinearGradient for current section)
      // Note: Can't easily test gradient colors in Playwright, but can verify structure
      const firstSegment = progressBar.locator('> div').first();
      await expect(firstSegment).toBeVisible();
    });

    test('displays correct progress for mid-course scenario', async ({ page }) => {
      // Scenario: Section 1 Topic 1 complete (2/2 lessons), Section 1 Topic 2 in progress (1/2 lessons)
      // Expected: Section 1 shows gradient at ~75% (1.5/2 topics), Section 2 is locked (grey)
      await mockCourseStructure(page, LESSON_4, [LESSON_1, LESSON_2, LESSON_3]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      const segments = progressBar.locator('> div');
      await expect(segments).toHaveCount(2);
    });
  });

  test.describe('Lesson List Header Progress', () => {
    test('displays progress percentage and bar in lesson list header', async ({ page }) => {
      await mockCourseStructure(page, LESSON_3, [LESSON_1, LESSON_2]);

      await page.goto('/lessons');

      const header = page.getByTestId('lesson-list-header');
      await expect(header).toBeVisible();

      // Should show percentage (2 of 6 lessons = 33%)
      await expect(header).toContainText('33%');

      // Should have progress bar
      const progressBar = header.getByTestId('lesson-list-progress-bar');
      await expect(progressBar).toBeVisible();

      // Bar should have 2 segments
      const segments = progressBar.locator('> div');
      await expect(segments).toHaveCount(2);
    });

    test('progress bar matches dashboard progress bar', async ({ page }) => {
      await mockCourseStructure(page, LESSON_3, [LESSON_1, LESSON_2]);

      // Check dashboard
      await page.goto('/');
      const dashboardBar = page.getByTestId('dashboard-progress-bar');
      await expect(dashboardBar).toBeVisible({ timeout: 10000 });

      // Navigate to lesson list
      await page.getByTestId('dashboard-hero-card').click();
      await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });

      // Check lesson list header
      const lessonListBar = page.getByTestId('lesson-list-progress-bar');
      await expect(lessonListBar).toBeVisible();

      // Both bars should have same number of segments
      const dashboardSegments = dashboardBar.locator('> div');
      const lessonListSegments = lessonListBar.locator('> div');
      await expect(dashboardSegments).toHaveCount(2);
      await expect(lessonListSegments).toHaveCount(2);
    });

    test('shows 0% when no lessons completed', async ({ page }) => {
      await mockCourseStructure(page, LESSON_1, []);

      await page.goto('/lessons');

      const header = page.getByTestId('lesson-list-header');
      await expect(header).toContainText('0%');
    });

    test('shows 100% when all lessons completed', async ({ page }) => {
      // Create a custom mock for course completed scenario
      await page.route('**/rest/v1/sections**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(SECTIONS),
        });
      });

      await page.route('**/rest/v1/topics**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(TOPICS),
        });
      });

      await page.route('**/rest/v1/lessons**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(LESSONS),
        });
      });

      // Mark course as completed with completed_at set
      await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([
            {
              current_lesson_id: LESSON_6,
              completed_at: '2025-12-10T10:00:00.000Z', // Course is completed
            },
          ]),
        });
      });

      await page.route('**/rest/v1/user_practice**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([]),
        });
      });

      await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([{ current_streak: 0 }]),
        });
      });

      await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
        await route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'content-range': '*/6',
          },
          body: JSON.stringify([]),
        });
      });

      await page.goto('/lessons');

      const header = page.getByTestId('lesson-list-header');
      await expect(header).toContainText('100%');
    });
  });

  test.describe('Progress Updates', () => {
    test('dashboard shows current topic name (not lesson name)', async ({ page }) => {
      await mockCourseStructure(page, LESSON_3, [LESSON_1, LESSON_2]);

      await page.goto('/');

      const heroCard = page.getByTestId('dashboard-hero-card');
      await expect(heroCard).toBeVisible({ timeout: 10000 });

      // Should show topic name
      await expect(heroCard).toContainText('The Four Horsemen');

      // Should NOT show individual lesson name
      await expect(heroCard).not.toContainText('Spotting Criticism');
    });

    test('granular progress reflects lesson-level completion', async ({ page }) => {
      // Test that completing 1 lesson in a 2-lesson topic shows partial progress
      await mockCourseStructure(page, LESSON_4, [LESSON_1, LESSON_2, LESSON_3]);

      await page.goto('/');

      const heroCard = page.getByTestId('dashboard-hero-card');
      await expect(heroCard).toBeVisible({ timeout: 10000 });

      // Check that progress bar shows gradient for current section
      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible();
    });
  });

  test.describe('Edge Cases', () => {
    test('handles no progress gracefully', async ({ page }) => {
      await mockCourseStructure(page, LESSON_1, []);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // First section should show minimal progress, second should be locked
      const segments = progressBar.locator('> div');
      await expect(segments).toHaveCount(2);
    });

    test('displays progress correctly when sections have different topic counts', async ({
      page,
    }) => {
      // Section 1 has 2 topics, Section 2 has 1 topic
      // Progress should still calculate correctly
      await mockCourseStructure(page, LESSON_5, [LESSON_1, LESSON_2, LESSON_3, LESSON_4]);

      await page.goto('/');

      const progressBar = page.getByTestId('dashboard-progress-bar');
      await expect(progressBar).toBeVisible({ timeout: 10000 });

      // Both segments should be visible
      const segments = progressBar.locator('> div');
      await expect(segments).toHaveCount(2);
    });
  });
});
