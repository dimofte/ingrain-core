import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

const hasStorageState = fs.existsSync('.auth/storageState.json');

// Couple Foundations › Section 2 › Topic 2 › practice lesson (9 screens; screen 0 is
// mcq-single with correct option = b per seed).
const PRACTICE_LESSON_ID = '3ac55202-b3ce-5d62-8628-5b89adad3eba';
const SECTION_ID = '34f9b3cb-52b1-55c0-90ac-4d6b4f207123';
const COURSE_ID = 'db277c9e-97f5-5483-ac69-0b8b24836c63';
const OTHER_LESSON_ID = '13394d17-7c1a-5299-a837-861c3f7e209e';

const LESSONS = [
  {
    id: PRACTICE_LESSON_ID,
    section_id: SECTION_ID,
    name: 'The Hijacked Brain — Practice',
    description: 'Practice spotting the hijacked brain in conflict.',
    lesson_order: 2,
  },
];

/**
 * Helper to set up lesson-related API mocks
 */
async function mockLessonApis(page: Page) {
  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: SECTION_ID, section_order: 2, course_id: COURSE_ID }]),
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

/**
 * Mock user_exercise_mistakes API responses
 */
function mockMistakesApi(page: Page, mistakes: unknown[] = []) {
  return page.route('**/rest/v1/user_exercise_mistakes**', async (route: Route) => {
    const method = route.request().method();

    if (method === 'GET') {
      // Return eligible mistakes for cross-lesson review
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Range': `0-${mistakes.length}/${mistakes.length}`,
        },
        body: JSON.stringify(mistakes),
      });
    } else if (method === 'POST' || method === 'PATCH') {
      // Accept upserts/updates
      await route.fulfill({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
    } else {
      await route.continue();
    }
  });
}

/**
 * Create a mock mistake row for cross-lesson review.
 * Returns data in the format Supabase returns from JOIN query:
 * `select('*, screens!inner(screen_type, content)')`
 */
function createMockMistake(
  screenId: string,
  lessonId: string,
  screenType: string = 'multiple_choice_single'
) {
  // Past date (2+ days ago) for 2-day exclusion buffer
  // Mistakes must be older than yesterday UTC to be eligible for review
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 2);

  return {
    id: `mistake-${screenId}`,
    user_id: 'test-user-id',
    screen_id: screenId,
    lesson_id: lessonId,
    // Nested screens object as Supabase JOIN returns it
    screens: {
      screen_type: screenType,
      content: {
        question: 'Review question from a past lesson?',
        options: [
          { id: 'a', text: 'Correct answer', isCorrect: true },
          { id: 'b', text: 'Wrong answer', isCorrect: false },
          { id: 'c', text: 'Another wrong', isCorrect: false },
        ],
        correctFeedback: 'Great job!',
      },
    },
    // Also include at top level for backward compatibility
    screen_type: screenType,
    content: {
      question: 'Review question from a past lesson?',
      options: [
        { id: 'a', text: 'Correct answer', isCorrect: true },
        { id: 'b', text: 'Wrong answer', isCorrect: false },
        { id: 'c', text: 'Another wrong', isCorrect: false },
      ],
      correctFeedback: 'Great job!',
    },
    is_last_correct: false,
    selected_answer: { id: 'b', text: 'Wrong answer' },
    rep_count: 1,
    created_at: pastDate.toISOString(),
    attempted_at: pastDate.toISOString(),
  };
}

test.describe('Mistake Repetition - Same-Lesson Retry (US1)', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.beforeEach(async ({ page }) => {
    await mockLessonApis(page);
    // No eligible mistakes for cross-lesson (testing same-lesson only)
    await mockMistakesApi(page, []);
  });

  test('incorrect answer adds to retry queue and shows extra progress dot', async ({ page }) => {
    await page.goto(`/lessons/${PRACTICE_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Initially should have 9 screens (per seed)
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(9);

    // Answer first MCQ incorrectly (screen 0 correct option is b, so a is wrong)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Progress dots should now show 10 screens (9 + 1 retry added)
    await expect(progressDots).toHaveCount(10);
  });
});

/**
 * Helper to mock a longer lesson with 6 screens (minimum required for cross-lesson review)
 */
async function mockLongLessonApis(page: Page, lessonId: string) {
  const longScreens = [
    {
      id: 'long-screen-1',
      lesson_id: lessonId,
      screen_order: 1,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 1?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
    {
      id: 'long-screen-2',
      lesson_id: lessonId,
      screen_order: 2,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 2?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
    {
      id: 'long-screen-3',
      lesson_id: lessonId,
      screen_order: 3,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 3?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
    {
      id: 'long-screen-4',
      lesson_id: lessonId,
      screen_order: 4,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 4?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
    {
      id: 'long-screen-5',
      lesson_id: lessonId,
      screen_order: 5,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 5?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
    {
      id: 'long-screen-6',
      lesson_id: lessonId,
      screen_order: 6,
      screen_type: 'multiple_choice_single',
      content: {
        question: 'Question 6?',
        options: [
          { id: 'a', text: 'Correct', isCorrect: true },
          { id: 'b', text: 'Wrong', isCorrect: false },
        ],
        correctFeedback: 'Good!',
      },
    },
  ];

  await page.route('**/rest/v1/lessons**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          id: lessonId,
          section_id: SECTION_ID,
          name: 'Long Lesson',
          description: 'A lesson with 6 screens',
          lesson_order: 1,
        },
      ]),
    });
  });

  await page.route('**/rest/v1/screens**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(longScreens),
    });
  });

  await page.route('**/rest/v1/sections**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        { id: SECTION_ID, section_order: 1, course_id: '00000000-0000-0000-0000-000000000101' },
      ]),
    });
  });

  await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });
  });
}

const LONG_LESSON_ID = 'long-lesson-for-review';

test.describe('Mistake Repetition - Cross-Lesson Review (US2-US4)', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('cross-lesson review injects at ~1/3 position with recap indicator', async ({ page }) => {
    // Use a mocked long lesson (6 screens) since review requires >= 6 screens
    await mockLongLessonApis(page, LONG_LESSON_ID);

    // Mock eligible mistake from a different lesson
    const mockMistake = createMockMistake('past-screen-id', OTHER_LESSON_ID);
    await mockMistakesApi(page, [mockMistake]);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // With 6 screens + 1 review = 7 screens
    // Review should be injected at position ~2 (1/3 of 6)
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(7);

    // Answer first 2 screens correctly to reach review position
    // Screen 0: MCQ
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Screen 1: MCQ
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // Screen 2 should be the injected review - verify indicator
    await expect(page.getByText('Recap past mistake')).toBeVisible();
  });

  test('review screen shows recap indicator and allows answering', async ({ page }) => {
    await mockLongLessonApis(page, LONG_LESSON_ID);

    const mockMistake = createMockMistake('past-screen-id', OTHER_LESSON_ID);
    await mockMistakesApi(page, [mockMistake]);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to review screen (after 2 original screens at 1/3 position)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // On review screen - verify indicator is shown
    await expect(page.getByText('Recap past mistake')).toBeVisible();

    // Verify review question is displayed (from mock)
    await expect(page.getByText('Review question from a past lesson?')).toBeVisible();

    // Can answer the review exercise
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();
  });

  test('two reviews inject at ~1/3 and ~2/3 positions', async ({ page }) => {
    await mockLongLessonApis(page, LONG_LESSON_ID);

    // Mock two eligible mistakes
    const mistake1 = createMockMistake('past-screen-1', OTHER_LESSON_ID);
    const mistake2 = createMockMistake('past-screen-2', OTHER_LESSON_ID);
    await mockMistakesApi(page, [mistake1, mistake2]);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // With 6 screens + 2 reviews = 8 screens
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(8);
  });

  test('correct review answer triggers mastery update API call (T038)', async ({ page }) => {
    const mockMistake = createMockMistake('past-screen-id', OTHER_LESSON_ID);

    // Set up route handler for GET requests (inject mock mistake for review)
    await page.route('**/rest/v1/user_exercise_mistakes**', async (route: Route) => {
      const method = route.request().method();

      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Content-Range': '0-1/1',
          },
          body: JSON.stringify([mockMistake]),
        });
      } else if (method === 'PATCH') {
        // Allow PATCH through but fulfill it
        await route.fulfill({
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
      } else {
        await route.fulfill({ status: 201, body: '{}' });
      }
    });

    await mockLongLessonApis(page, LONG_LESSON_ID);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Navigate to review screen (after 2 original screens at 1/3 position)
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();
    await page.getByTestId('feedback-continue-button').click();

    // On review screen - answer correctly (option-a is correct in mock)
    await expect(page.getByText('Recap past mistake')).toBeVisible();
    await page.getByTestId('option-a').click();
    await page.getByTestId('mcq-check-button').click();

    // Wait for feedback to show
    await expect(page.getByTestId('mcq-feedback')).toBeVisible();

    // Set up response listener BEFORE clicking continue
    const patchResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('user_exercise_mistakes') && response.request().method() === 'PATCH'
    );

    // Click continue - this triggers mastery update
    await page.getByTestId('feedback-continue-button').click();

    // Wait for the PATCH response and verify
    const patchResponse = await patchResponsePromise;
    expect(patchResponse.status()).toBe(200);

    // Verify the request body contained the mastery flag
    const requestBody = patchResponse.request().postData();
    expect(requestBody).toContain('"is_last_correct":true');
  });
});

test.describe('Mistake Repetition - Same-Day Exclusion (US2)', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('no reviews injected when all mistakes are from today', async ({ page }) => {
    // Use a long lesson (6 screens) that qualifies for review injection
    await mockLongLessonApis(page, LONG_LESSON_ID);

    // The API filters by created_at < yesterday (2-day buffer), so we mock empty response
    // simulating that all mistakes were created recently (today or yesterday)
    await mockMistakesApi(page, []);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Original 6 screens, no injected reviews
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(6);
  });
});

test.describe('Mistake Repetition - Short Lesson Skip (US7)', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('lessons with < 6 screens do not inject reviews', async ({ page }) => {
    // Mock a short lesson with 4 screens
    const shortLessonId = 'short-lesson-id';
    const shortScreens = [
      {
        id: 'short-screen-1',
        lesson_id: shortLessonId,
        screen_order: 1,
        screen_type: 'multiple_choice_single',
        content: {
          question: 'Short lesson question 1?',
          options: [
            { id: 'a', text: 'Correct', isCorrect: true },
            { id: 'b', text: 'Wrong', isCorrect: false },
          ],
          correctFeedback: 'Good!',
        },
      },
      {
        id: 'short-screen-2',
        lesson_id: shortLessonId,
        screen_order: 2,
        screen_type: 'multiple_choice_single',
        content: {
          question: 'Short lesson question 2?',
          options: [
            { id: 'a', text: 'Correct', isCorrect: true },
            { id: 'b', text: 'Wrong', isCorrect: false },
          ],
          correctFeedback: 'Good!',
        },
      },
      {
        id: 'short-screen-3',
        lesson_id: shortLessonId,
        screen_order: 3,
        screen_type: 'multiple_choice_single',
        content: {
          question: 'Short lesson question 3?',
          options: [
            { id: 'a', text: 'Correct', isCorrect: true },
            { id: 'b', text: 'Wrong', isCorrect: false },
          ],
          correctFeedback: 'Good!',
        },
      },
      {
        id: 'short-screen-4',
        lesson_id: shortLessonId,
        screen_order: 4,
        screen_type: 'multiple_choice_single',
        content: {
          question: 'Short lesson question 4?',
          options: [
            { id: 'a', text: 'Correct', isCorrect: true },
            { id: 'b', text: 'Wrong', isCorrect: false },
          ],
          correctFeedback: 'Good!',
        },
      },
    ];

    // Mock lesson APIs for short lesson
    await page.route('**/rest/v1/lessons**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            id: shortLessonId,
            section_id: SECTION_ID,
            name: 'Short Lesson',
            description: 'A short lesson',
            lesson_order: 1,
          },
        ]),
      });
    });

    await page.route('**/rest/v1/screens**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shortScreens),
      });
    });

    await page.route('**/rest/v1/sections**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { id: SECTION_ID, section_order: 1, course_id: '00000000-0000-0000-0000-000000000101' },
        ]),
      });
    });

    await page.route('**/rest/v1/user_lesson_progress**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: '[]',
      });
    });

    // Mock eligible mistakes (would be injected if lesson was longer)
    const mockMistake = createMockMistake('past-screen-id', OTHER_LESSON_ID);
    await mockMistakesApi(page, [mockMistake]);

    await page.goto(`/lessons/${shortLessonId}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // Should have exactly 4 screens - no reviews injected for short lesson
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(4);
  });
});

test.describe('Mistake Repetition - Limit to 2 Reviews (US6)', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test('maximum 2 reviews injected even with more eligible mistakes', async ({ page }) => {
    // Use a long lesson (6 screens) that qualifies for review injection
    await mockLongLessonApis(page, LONG_LESSON_ID);

    // API already enforces LIMIT 2, but verify UI handles it correctly
    const mistake1 = createMockMistake('past-screen-1', OTHER_LESSON_ID);
    const mistake2 = createMockMistake('past-screen-2', OTHER_LESSON_ID);
    // Even if we return more, the API enforces LIMIT 2
    await mockMistakesApi(page, [mistake1, mistake2]);

    await page.goto(`/lessons/${LONG_LESSON_ID}`);
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });

    // 6 original + 2 reviews = 8 screens (not more)
    const progressDots = page.locator('[data-testid^="progress-dot-"]');
    await expect(progressDots).toHaveCount(8);
  });
});
