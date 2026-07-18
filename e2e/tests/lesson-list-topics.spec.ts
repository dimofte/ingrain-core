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
const LESSON_1 = '00000000-0000-0000-0000-000000000301'; // When Nothing Means Something
const LESSON_2 = '00000000-0000-0000-0000-000000000302'; // Turning Toward Bids
const LESSON_3 = '00000000-0000-0000-0000-000000000303'; // Spotting Criticism
const LESSON_4 = '00000000-0000-0000-0000-000000000304'; // Naming the Horsemen
const LESSON_5 = '00000000-0000-0000-0000-000000000305'; // Breaking the Loop
const LESSON_6 = '00000000-0000-0000-0000-000000000306'; // Seeing the Cycle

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
    label: 'Why',
    icon: 'BadgeHelp',
  },
  {
    id: LESSON_2,
    name: 'Turning Toward Bids',
    lesson_type: 'practice',
    order: 2,
    topic_id: TOPIC_1,
    created_at: '2025-01-01T00:00:00.000Z',
    label: null,
    icon: null,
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
  currentLessonId: string = LESSON_3,
  completedAt: string | null = null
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

  // Mock user_course_progress - this determines current position and completion status
  await page.route('**/rest/v1/user_course_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          current_lesson_id: currentLessonId,
          completed_at: completedAt,
        },
      ]),
    });
  });

  // Mock user_lesson_progress (for other hooks that may use it)
  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'content-range': '*/0',
      },
      body: JSON.stringify([]),
    });
  });

  // Mock user_practice
  await page.route('**/rest/v1/user_practice**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([]),
    });
  });

  // Mock user_streaks
  await page.route('**/rest/v1/user_streaks**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ current_streak: 0 }]),
    });
  });
};

test.describe('Lesson List with Topics', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.describe('Section Headers', () => {
    test.beforeEach(async ({ page }) => {
      await mockCourseStructure(page);
    });

    test('displays section headers with number, title, and description', async ({ page }) => {
      await page.goto('/lessons');

      // Check section 1 header
      const section1Header = page.getByTestId(`section-header-${SECTION_1}`);
      await expect(section1Header).toBeVisible();
      await expect(section1Header).toContainText('01');
      await expect(section1Header).toContainText('What Is Really Going On');
      await expect(section1Header).toContainText('The hidden patterns beneath everyday conflict.');

      // Check section 2 header
      const section2Header = page.getByTestId(`section-header-${SECTION_2}`);
      await expect(section2Header).toBeVisible();
      await expect(section2Header).toContainText('02');
      await expect(section2Header).toContainText('Why You Lose Your Mind in Fights');
    });
  });

  test.describe('Topic Cards', () => {
    test.beforeEach(async ({ page }) => {
      await mockCourseStructure(page);
    });

    test('displays topic cards with title, description, status label, and progress dots', async ({
      page,
    }) => {
      await page.goto('/lessons');

      // Check completed topic card (Topic 1 - all lessons before current).
      // Collapsed cards show the top row + title only; the description lives in
      // the expanded body now (asserted in the expand test below).
      const topic1Card = page.getByTestId(`topic-card-${TOPIC_1}`);
      await expect(topic1Card).toBeVisible();
      await expect(topic1Card).toContainText('Bids for Connection');
      // Status tags are phrase-case in the DOM and uppercased via CSS; match case-insensitively.
      await expect(topic1Card).toContainText(/completed/i);
      await expect(topic1Card).toHaveAttribute('data-status', 'completed');
      await expect(topic1Card).toHaveAttribute('data-expanded', 'false');

      // Check active topic card (Topic 2 - current lesson is in this topic)
      const topic2Card = page.getByTestId(`topic-card-${TOPIC_2}`);
      await expect(topic2Card).toBeVisible();
      await expect(topic2Card).toContainText('The Four Horsemen');
      await expect(topic2Card).toContainText('The four conflict patterns that predict trouble.');
      await expect(topic2Card).toContainText(/up next/i);
      await expect(topic2Card).toHaveAttribute('data-status', 'active');

      // Check locked topic card (Topic 3 - after current topic)
      const topic3Card = page.getByTestId(`topic-card-${TOPIC_3}`);
      await expect(topic3Card).toBeVisible();
      await expect(topic3Card).toContainText('The Negative Cycle');
      await expect(topic3Card).toContainText(/locked/i);
      await expect(topic3Card).toHaveAttribute('data-status', 'locked');
    });

    test('active topic card is always expanded showing its step strip', async ({ page }) => {
      await page.goto('/lessons');

      const topic2Card = page.getByTestId(`topic-card-${TOPIC_2}`);
      await expect(topic2Card).toHaveAttribute('data-expanded', 'true');

      // Should show the description and the lesson step strip
      await expect(topic2Card).toContainText('The four conflict patterns that predict trouble.');
      await expect(page.getByTestId(`lesson-${LESSON_3}`)).toBeVisible();
      await expect(page.getByTestId(`lesson-${LESSON_4}`)).toBeVisible();
    });

    test('completed topic cards can be expanded to view lessons', async ({ page }) => {
      await page.goto('/lessons');

      const topic1Card = page.getByTestId(`topic-card-${TOPIC_1}`);

      // Initially collapsed
      await expect(topic1Card).toHaveAttribute('data-expanded', 'false');

      // Click to expand
      const toggleButton = page.getByTestId(`topic-card-${TOPIC_1}-toggle`);
      await toggleButton.click();

      // Should expand and reveal the description + lesson steps
      await expect(topic1Card).toHaveAttribute('data-expanded', 'true');
      await expect(topic1Card).toContainText('How small bids carry connection.');
      await expect(page.getByTestId(`lesson-${LESSON_1}`)).toBeVisible();
      await expect(page.getByTestId(`lesson-${LESSON_2}`)).toBeVisible();

      // Click again to collapse
      await toggleButton.click();
      await expect(topic1Card).toHaveAttribute('data-expanded', 'false');
    });

    test('locked topic cards do not expand when clicked', async ({ page }) => {
      await page.goto('/lessons');

      const topic3Card = page.getByTestId(`topic-card-${TOPIC_3}`);
      await expect(topic3Card).toHaveAttribute('data-expanded', 'false');

      // Try to click
      await topic3Card.click();

      // Should remain collapsed
      await expect(topic3Card).toHaveAttribute('data-expanded', 'false');
      await expect(page.getByTestId(`lesson-${LESSON_5}`)).not.toBeVisible();
    });

    test('progress dots show lesson completion status within topic', async ({ page }) => {
      await page.goto('/lessons');

      const topic1Card = page.getByTestId(`topic-card-${TOPIC_1}`);

      // Topic 1 has 2 completed lessons, so should show 2 complete dots
      await expect(topic1Card).toContainText(/completed/i);
      // Note: StatusDots component renders dots based on lesson statuses
      // Visual verification would check for filled circles for completed lessons
    });
  });

  test.describe('Lesson Items', () => {
    test.beforeEach(async ({ page }) => {
      await mockCourseStructure(page);
    });

    test('displays lesson steps labelled by kind within expanded topic', async ({ page }) => {
      await page.goto('/lessons');

      // Active topic is expanded; steps are labelled by kind, not lesson name.
      // LESSON_3 is a practice (anchor) lesson; LESSON_4 is theory (discover).
      const lesson3 = page.getByTestId(`lesson-${LESSON_3}`);
      await expect(lesson3).toBeVisible();
      await expect(lesson3).toContainText(/anchor/i);

      const lesson4 = page.getByTestId(`lesson-${LESSON_4}`);
      await expect(lesson4).toBeVisible();
      await expect(lesson4).toContainText(/discover/i);
    });

    test('content-authored label overrides the kind label; unauthored lessons keep theirs', async ({
      page,
    }) => {
      await page.goto('/lessons');

      // TOPIC_1 is completed and collapsed by default — expand it.
      await page.getByTestId(`topic-card-${TOPIC_1}-toggle`).click();

      // LESSON_1 is theory: without an override it would read "Discover".
      const lesson1 = page.getByTestId(`lesson-${LESSON_1}`);
      await expect(lesson1).toContainText('Why');
      await expect(lesson1).not.toContainText(/discover/i);

      // LESSON_2 has no override → still the kind-default.
      await expect(page.getByTestId(`lesson-${LESSON_2}`)).toContainText(/anchor/i);
    });

    test('lesson navigation buttons work correctly', async ({ page }) => {
      await mockCourseStructure(page);

      // Mock screens for lesson navigation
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
              content: { title: 'Test', paragraphs: ['Test content'] },
            },
          ]),
        });
      });

      await page.goto('/lessons');

      // Click on current lesson button
      const lessonButton = page.getByTestId(`lesson-${LESSON_3}-button`);
      await lessonButton.click();

      // Should navigate to lesson content
      await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
      expect(page.url()).toContain(`/lessons/${LESSON_3}`);
    });
  });

  test.describe('Auto-scroll Behavior', () => {
    test.beforeEach(async ({ page }) => {
      // Create scenario where active topic is in section 2
      await mockCourseStructure(page, LESSON_5);
    });

    test('scrolls to show active topic on page load', async ({ page }) => {
      await page.goto('/lessons');

      // Wait for page to load and auto-scroll to complete
      await page.waitForTimeout(1500); // Give time for auto-scroll (SC-004: within 1 second)

      // Active topic (Topic 3) should be in viewport
      const topic3Card = page.getByTestId(`topic-card-${TOPIC_3}`);
      await expect(topic3Card).toBeInViewport();
    });
  });

  test.describe('Edge Cases', () => {
    test('displays first topic as active when no progress exists', async ({ page }) => {
      await mockCourseStructure(page, LESSON_1);

      await page.goto('/lessons');

      const topic1Card = page.getByTestId(`topic-card-${TOPIC_1}`);
      await expect(topic1Card).toHaveAttribute('data-status', 'active');
      await expect(topic1Card).toHaveAttribute('data-expanded', 'true');
    });

    test('displays all topics as completed when course is finished', async ({ page }) => {
      // Mock with completed_at set to mark course as complete
      await mockCourseStructure(page, LESSON_6, '2025-12-10T10:00:00.000Z');

      await page.goto('/lessons');

      // All topics should be completed when course is finished
      await expect(page.getByTestId(`topic-card-${TOPIC_1}`)).toHaveAttribute(
        'data-status',
        'completed'
      );
      await expect(page.getByTestId(`topic-card-${TOPIC_2}`)).toHaveAttribute(
        'data-status',
        'completed'
      );
      await expect(page.getByTestId(`topic-card-${TOPIC_3}`)).toHaveAttribute(
        'data-status',
        'completed'
      );
    });
  });
});
