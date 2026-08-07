import fs from 'node:fs';
import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * Daily primer pacing limits — see docs/specs/plans/2026-08-06-primer-pacing-limits.md
 * and docs/design/pacing-design.html.
 *
 * The fixture course deliberately has six topics: only the first is the exempt
 * opening arc, so T2..T6 are where pacing can actually bite.
 */

const hasStorageState = fs.existsSync('.auth/storageState.json');
const COURSE_ID = '00000000-0000-0000-0000-000000000101';

const SECTION_1 = '00000000-0000-0000-0000-000000000201';
const SECTION_2 = '00000000-0000-0000-0000-000000000202';
const SECTION_3 = '00000000-0000-0000-0000-000000000203';

const TOPIC_1 = '00000000-0000-0000-0000-000000000401'; // exempt (1.1)
const TOPIC_2 = '00000000-0000-0000-0000-000000000402'; // first topic that counts
const TOPIC_3 = '00000000-0000-0000-0000-000000000403';
const TOPIC_4 = '00000000-0000-0000-0000-000000000404';
const TOPIC_5 = '00000000-0000-0000-0000-000000000405';
const TOPIC_6 = '00000000-0000-0000-0000-000000000406';

const LESSON_1 = '00000000-0000-0000-0000-000000000301'; // T1 primer
const LESSON_2 = '00000000-0000-0000-0000-000000000302'; // T2 primer
const LESSON_3 = '00000000-0000-0000-0000-000000000303'; // T3 primer
const LESSON_4 = '00000000-0000-0000-0000-000000000304'; // T4 primer
const LESSON_5 = '00000000-0000-0000-0000-000000000305'; // T4 drill
const LESSON_6 = '00000000-0000-0000-0000-000000000306'; // T5 primer
const LESSON_7 = '00000000-0000-0000-0000-000000000307'; // T6 primer
const LESSON_8 = '00000000-0000-0000-0000-000000000308'; // T6 drill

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
  {
    id: SECTION_3,
    name: 'The Body Speaks',
    description: 'What you say before you say anything.',
    section_order: 3,
    course_id: COURSE_ID,
    created_at: '2025-01-01T00:00:00.000Z',
  },
];

const topic = (id: string, name: string, order: number, sectionId: string) => ({
  id,
  name,
  description: `${name} — teaser.`,
  order,
  section_id: sectionId,
  created_at: '2025-01-01T00:00:00.000Z',
});

const TOPICS = [
  topic(TOPIC_1, 'Bids for Connection', 1, SECTION_1),
  topic(TOPIC_2, 'The Four Horsemen', 2, SECTION_1),
  topic(TOPIC_3, 'The Negative Cycle', 1, SECTION_2),
  topic(TOPIC_4, 'Seeing Clearly Before Speaking', 2, SECTION_2),
  topic(TOPIC_5, 'The Weight of a Pause', 1, SECTION_3),
  topic(TOPIC_6, 'Reading the Room', 2, SECTION_3),
];

const lesson = (
  id: string,
  name: string,
  type: 'theory' | 'practice',
  order: number,
  topicId: string
) => ({
  id,
  name,
  lesson_type: type,
  order,
  topic_id: topicId,
  created_at: '2025-01-01T00:00:00.000Z',
  label: null,
  icon: null,
});

const LESSONS = [
  lesson(LESSON_1, 'When Nothing Means Something', 'theory', 1, TOPIC_1),
  lesson(LESSON_2, 'Spotting Criticism', 'theory', 1, TOPIC_2),
  lesson(LESSON_3, 'Breaking the Loop', 'theory', 1, TOPIC_3),
  lesson(LESSON_4, 'The Story and the Facts', 'theory', 1, TOPIC_4),
  lesson(LESSON_5, 'The Story and the Facts — Practice', 'practice', 2, TOPIC_4),
  lesson(LESSON_6, 'Silence That Works', 'theory', 1, TOPIC_5),
  lesson(LESSON_7, 'Before Anyone Speaks', 'theory', 1, TOPIC_6),
  lesson(LESSON_8, 'Before Anyone Speaks — Practice', 'practice', 2, TOPIC_6),
];

/**
 * @param currentLessonId where the user is in the course
 * @param completedToday lesson ids the pacing query should report as finished today
 */
const mockCourse = async (page: Page, currentLessonId: string, completedToday: string[]) => {
  const json = (body: unknown) => async (route: Route) =>
    route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  await page.route('**/rest/v1/sections**', json(SECTIONS));
  await page.route('**/rest/v1/topics**', json(TOPICS));
  await page.route('**/rest/v1/lessons**', json(LESSONS));
  await page.route(
    '**/rest/v1/user_course_progress**',
    json([{ current_lesson_id: currentLessonId, completed_at: null }])
  );
  // The pacing query — everything this user first completed today.
  await page.route(
    '**/rest/v1/user_lesson_progress**',
    json(completedToday.map((lesson_id) => ({ lesson_id })))
  );
  await page.route('**/rest/v1/user_streaks**', json([{ current_streak: 0 }]));
  await page.route('**/rest/v1/user_practice**', json([]));
  await page.route('**/rest/v1/user_quests**', json([]));
  await page.route('**/rest/v1/quests**', json([]));
};

test.describe('Primer pacing limits', () => {
  test.use({ storageState: '.auth/storageState.json' });
  test.skip(!hasStorageState, 'Missing authenticated storage state');

  test.describe('Soft limit — one primer already done today', () => {
    // One non-exempt primer done today (T4), next up is a primer in a different topic.
    test.beforeEach(async ({ page }) => {
      await mockCourse(page, LESSON_6, [LESSON_4]);
      await page.goto('/lessons');
    });

    test('the limited topic starts collapsed but stays expandable', async ({ page }) => {
      const card = page.getByTestId(`topic-card-${TOPIC_5}`);
      await expect(card).toHaveAttribute('data-status', 'active');
      await expect(card).toHaveAttribute('data-expanded', 'false');

      await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();
      await expect(card).toHaveAttribute('data-expanded', 'true');
      await expect(page.getByTestId(`lesson-${LESSON_6}`)).toBeVisible();
    });

    test('the topic the note points back at is open on arrival', async ({ page }) => {
      // The last topic opened — what the dashboard's 'Latest topic' card names — so the
      // list does not land on a screenful of collapsed rows.
      await expect(page.getByTestId(`topic-card-${TOPIC_4}`)).toHaveAttribute(
        'data-expanded',
        'true'
      );
    });

    test('the chip keeps its kind label and says nothing until tapped', async ({ page }) => {
      await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();

      // Soft-limited steps are de-emphasised, not renamed.
      await expect(page.getByTestId(`lesson-${LESSON_6}`)).toContainText(/discover/i);
      // The note is mounted (so it can animate) but folded shut to zero height.
      const note = page.getByTestId(`topic-card-${TOPIC_5}-pacing`);
      await expect(note).toHaveAttribute('data-open', 'false');
      await expect(note).toBeHidden();
    });

    test('tapping the chip reveals the explanation and both actions', async ({ page }) => {
      await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();
      await page.getByTestId(`lesson-${LESSON_6}-button`).click();

      const note = page.getByTestId(`topic-card-${TOPIC_5}-pacing`);
      await expect(note).toHaveAttribute('data-pacing', 'soft');
      await expect(note).toContainText('Keep going if it feels right');
      await expect(page.getByTestId(`topic-card-${TOPIC_5}-pacing-continue-now`)).toBeVisible();
      await expect(
        page.getByTestId(`topic-card-${TOPIC_5}-pacing-continue-tomorrow`)
      ).toBeVisible();

      // The chip itself must not navigate — that's what "Continue now" is for.
      expect(new URL(page.url()).pathname).toBe('/lessons');
    });

    test('"Continue now" opens the lesson anyway', async ({ page }) => {
      await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();
      await page.getByTestId(`lesson-${LESSON_6}-button`).click();
      await page.getByTestId(`topic-card-${TOPIC_5}-pacing-continue-now`).click();

      await page.waitForURL(`**/lessons/${LESSON_6}`);
    });

    test('"Continue tomorrow" folds the note away again', async ({ page }) => {
      await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();
      await page.getByTestId(`lesson-${LESSON_6}-button`).click();
      await expect(page.getByTestId(`topic-card-${TOPIC_5}-pacing-text`)).toBeVisible();

      await page.getByTestId(`topic-card-${TOPIC_5}-pacing-continue-tomorrow`).click();
      // Still mounted so the collapse animates, but shut and out of the a11y tree.
      const note = page.getByTestId(`topic-card-${TOPIC_5}-pacing`);
      await expect(note).toHaveAttribute('data-open', 'false');
      await expect(note).toHaveAttribute('aria-hidden', 'true');
      await expect(note).toBeHidden();
    });
  });

  test.describe('Hard limit — two topics already opened today', () => {
    test.beforeEach(async ({ page }) => {
      await mockCourse(page, LESSON_7, [LESSON_4, LESSON_6]);
      await page.goto('/lessons');
      await page.getByTestId(`topic-card-${TOPIC_6}-toggle`).click();
    });

    test('the topic the note points back at is open on arrival', async ({ page }) => {
      await expect(page.getByTestId(`topic-card-${TOPIC_5}`)).toHaveAttribute(
        'data-expanded',
        'true'
      );
    });

    test('the chip is relabelled and the note needs no tap', async ({ page }) => {
      await expect(page.getByTestId(`lesson-${LESSON_7}`)).toContainText(/tomorrow/i);

      const note = page.getByTestId(`topic-card-${TOPIC_6}-pacing`);
      await expect(note).toHaveAttribute('data-pacing', 'hard');
      await expect(note).toContainText('The next topic unlocks tomorrow');
    });

    test('there is nothing to decide — no actions, and the chip is inert', async ({ page }) => {
      await expect(page.getByTestId(`topic-card-${TOPIC_6}-pacing-continue-now`)).toHaveCount(0);
      // A hard-limited step renders no Pressable at all.
      await expect(page.getByTestId(`lesson-${LESSON_7}-button`)).toHaveCount(0);

      await page.getByTestId(`lesson-${LESSON_7}`).click();
      expect(new URL(page.url()).pathname).toBe('/lessons');
    });
  });

  test.describe('Dashboard hero', () => {
    const hero = (page: Page) => page.getByTestId('dashboard-hero-card');

    test('keeps pointing forward while the primer’s anchor is still open', async ({ page }) => {
      // T4's primer is done today; its anchor drill (L5) is what's up next.
      await mockCourse(page, LESSON_5, [LESSON_4]);
      await page.goto('/');

      await expect(hero(page)).toBeVisible({ timeout: 10000 });
      await expect(hero(page)).toHaveAttribute('data-variant', 'next');
    });

    test('turns around once that anchor is done', async ({ page }) => {
      await mockCourse(page, LESSON_6, [LESSON_4, LESSON_5]);
      await page.goto('/');

      await expect(hero(page)).toBeVisible({ timeout: 10000 });
      await expect(hero(page)).toHaveAttribute('data-variant', 'latestTopic');
    });
  });

  test.describe('Exemptions', () => {
    test('the opening arc never shows a limit', async ({ page }) => {
      // The whole exempt arc done today, so the first topic past it is still free.
      await mockCourse(page, LESSON_2, [LESSON_1]);
      await page.goto('/lessons');

      const card = page.getByTestId(`topic-card-${TOPIC_2}`);
      // Not limited → the active topic is expanded by default, as it has always been.
      await expect(card).toHaveAttribute('data-expanded', 'true');
      await expect(page.getByTestId(`topic-card-${TOPIC_2}-pacing-text`)).toHaveCount(0);
      await expect(page.getByTestId(`lesson-${LESSON_2}`)).toContainText(/discover/i);
    });

    test('a drill is never limited, even at the hard limit', async ({ page }) => {
      // Primers finished in two different topics today (T4 + T5) — the day's budget is
      // spent — but the next lesson is a drill, which pacing never touches.
      await mockCourse(page, LESSON_8, [LESSON_4, LESSON_6]);
      await page.goto('/lessons');

      const card = page.getByTestId(`topic-card-${TOPIC_6}`);
      await expect(card).toHaveAttribute('data-expanded', 'true');
      await expect(page.getByTestId(`topic-card-${TOPIC_6}-pacing-text`)).toHaveCount(0);
      await expect(page.getByTestId(`lesson-${LESSON_8}-button`)).toBeVisible();
    });
  });
});
