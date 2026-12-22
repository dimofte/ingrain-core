import { expect, test, type Page, type Route } from '@playwright/test';
import { apiFetch } from '../helpers/api';

/**
 * Replaying a completed lesson (Constitution I) and the offline cold start.
 *
 * A replay sends the completion like any finish, but must not move the user backwards
 * or count as a new lesson for today's pacing — on the client (optimistic update) or on
 * the server (pointer). The fixture mirrors pacing-limits.spec.ts: topic 1 is the exempt
 * opening arc, so the replayed primer sits in topic 2, where a wrong count would show.
 */

const COURSE_ID = '00000000-0000-0000-0000-000000000101';

const SECTION_1 = '00000000-0000-0000-0000-000000000201';
const SECTION_2 = '00000000-0000-0000-0000-000000000202';
const SECTION_3 = '00000000-0000-0000-0000-000000000203';

const TOPIC_1 = '00000000-0000-0000-0000-000000000401'; // exempt (1.1)
const TOPIC_2 = '00000000-0000-0000-0000-000000000402';
const TOPIC_3 = '00000000-0000-0000-0000-000000000403';
const TOPIC_4 = '00000000-0000-0000-0000-000000000404';
const TOPIC_5 = '00000000-0000-0000-0000-000000000405';

const LESSON_1 = '00000000-0000-0000-0000-000000000301'; // T1 primer
const LESSON_2 = '00000000-0000-0000-0000-000000000302'; // T2 primer — replayed
const LESSON_3 = '00000000-0000-0000-0000-000000000303'; // T3 primer
const LESSON_4 = '00000000-0000-0000-0000-000000000304'; // T4 primer — done today
const LESSON_5 = '00000000-0000-0000-0000-000000000305'; // T5 primer — current

const section = (id: string, name: string, order: number) => ({
  id,
  name,
  description: `${name} — description.`,
  section_order: order,
  course_id: COURSE_ID,
  created_at: '2025-01-01T00:00:00.000Z',
});

const topic = (id: string, name: string, order: number, sectionId: string) => ({
  id,
  name,
  description: `${name} — teaser.`,
  order,
  section_id: sectionId,
  created_at: '2025-01-01T00:00:00.000Z',
});

const lesson = (id: string, name: string, order: number, topicId: string) => ({
  id,
  name,
  lesson_type: 'theory',
  order,
  topic_id: topicId,
  created_at: '2025-01-01T00:00:00.000Z',
  label: null,
  icon: null,
});

const SECTIONS = [
  section(SECTION_1, 'Light and Water', 1),
  section(SECTION_2, 'Growing On', 2),
  section(SECTION_3, 'Through the Year', 3),
];

const TOPICS = [
  topic(TOPIC_1, 'Finding the Light', 1, SECTION_1),
  topic(TOPIC_2, 'Watering Well', 2, SECTION_1),
  topic(TOPIC_3, 'A Bigger Pot', 1, SECTION_2),
  topic(TOPIC_4, 'Feeding Plants', 2, SECTION_2),
  topic(TOPIC_5, 'Winter Rest', 1, SECTION_3),
];

const LESSONS = [
  lesson(LESSON_1, 'Reading a Window', 1, TOPIC_1),
  lesson(LESSON_2, 'Testing the Soil', 1, TOPIC_2),
  lesson(LESSON_3, 'Loosening the Roots', 1, TOPIC_3),
  lesson(LESSON_4, 'How Much Food', 1, TOPIC_4),
  lesson(LESSON_5, 'Watering Less', 1, TOPIC_5),
];

const SCREENS = [
  {
    id: '00000000-0000-0000-0000-000000030201',
    lesson_id: LESSON_2,
    screen_order: 1,
    screen_type: 'info',
    content: { title: 'Replay', paragraphs: ['Seen it before, worth seeing again.'] },
  },
];

type Server = { completeRequests: string[] };

/**
 * Mock the course at LESSON_5 with one non-exempt primer (LESSON_4) done today: LESSON_5's
 * topic is soft-limited. Counting the replayed LESSON_2 as a second topic opened today
 * would turn that into the hard limit. The server side is static, like the real API: a
 * replay changes neither the pointer nor today's first completions.
 */
const mockServer = async (page: Page): Promise<Server> => {
  const server: Server = { completeRequests: [] };
  const json = (body: unknown) => async (route: Route) =>
    route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  await page.route('**/v1/sections**', json(SECTIONS));
  await page.route('**/v1/topics**', json(TOPICS));
  await page.route('**/v1/lessons**', json(LESSONS));
  await page.route('**/v1/screens**', json(SCREENS));
  await page.route(
    '**/v1/me/course-progress**',
    json([{ current_lesson_id: LESSON_5, completed_at: null }])
  );
  await page.route('**/v1/me/lesson-progress**', json([{ lesson_id: LESSON_4 }]));
  await page.route('**/v1/me/streak**', json([{ current_streak: 1, active_days: 1 }]));
  await page.route('**/v1/me/quests**', json([]));
  await page.route('**/v1/quests/count**', json({ count: 0 }));
  await page.route('**/v1/me/lessons/*/complete', async (route: Route) => {
    server.completeRequests.push(route.request().url());
    await route.fulfill({ status: 204 });
  });
  return server;
};

const hero = (page: Page) => page.getByTestId('dashboard-hero-card');

/**
 * With a primer already spent today the hero shows the last topic opened before the
 * current one (T4). It is derived from the course pointer, so a pointer moved back to
 * the replayed lesson would name a different topic.
 */
const expectHeroOnLatestTopic = async (page: Page) => {
  await expect(hero(page)).toBeVisible({ timeout: 10000 });
  await expect(hero(page)).toHaveAttribute('data-variant', 'latestTopic');
  await expect(hero(page)).toContainText('Feeding Plants');
};

/**
 * The current primer is still current, and soft-limited: it keeps its button, where the
 * hard limit (a second topic counted today) would relabel it "tomorrow".
 */
const expectCurrentLessonSoftLimited = async (page: Page) => {
  const card = page.getByTestId(`topic-card-${TOPIC_5}`);
  await expect(card).toHaveAttribute('data-status', 'active');
  if ((await card.getAttribute('data-expanded')) !== 'true') {
    await page.getByTestId(`topic-card-${TOPIC_5}-toggle`).click();
  }
  await expect(page.getByTestId(`lesson-${LESSON_5}-button`)).toBeVisible();
  await expect(page.getByTestId(`lesson-${LESSON_5}`)).not.toContainText(/tomorrow/i);
};

test.describe('Lesson replay', () => {
  test('replaying a completed lesson sends the completion but keeps progress and pacing', async ({
    page,
  }) => {
    const server = await mockServer(page);

    await page.goto('/');
    await expectHeroOnLatestTopic(page);

    // Dashboard -> lesson list -> the completed primer in topic 2.
    await hero(page).click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
    await expectCurrentLessonSoftLimited(page);
    await page.getByTestId(`topic-card-${TOPIC_2}-toggle`).click();
    await page.getByTestId(`lesson-${LESSON_2}-button`).click();
    await page.waitForURL(`**/lessons/${LESSON_2}`);

    // Finish it: the single info screen's continue completes the lesson.
    await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 10000 });
    const completeRequest = page.waitForRequest(
      (req) => req.method() === 'POST' && req.url().includes(`/v1/me/lessons/${LESSON_2}/complete`)
    );
    await page.getByTestId('info-continue-button').click();
    await completeRequest;

    // The current primer is paced, so the sheet offers only the way back to the dashboard.
    await page.getByTestId('lesson-complete-dashboard').click();
    expect(server.completeRequests).toHaveLength(1);

    // Progress: the dashboard still reads the same pointer, not the replayed lesson.
    await expectHeroOnLatestTopic(page);
    await expect(hero(page)).not.toContainText('Watering Well');

    // Pacing: still one topic opened today, so the current primer stays soft-limited.
    await hero(page).click();
    await expect(page.getByTestId('lesson-list-container')).toBeVisible({ timeout: 10000 });
    await expectCurrentLessonSoftLimited(page);
  });

  test('a cold start without network shows the cached dashboard', async ({ page }) => {
    await mockServer(page);

    // Online first load fills the persisted query cache.
    await page.goto('/');
    await expectHeroOnLatestTopic(page);
    // The persister writes at most every 3 s.
    await page.waitForTimeout(4000);

    // Now the API is unreachable: every data request fails at the network level.
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.route('**/v1/**', (route) => route.abort('internetdisconnected'));
    await page.reload();

    // Restored from storage: the dashboard is rendered from cache, no endless spinner.
    await expectHeroOnLatestTopic(page);
    await expect(page.getByTestId('dashboard-retry-button')).toHaveCount(0);
  });
});

test.describe('Lesson replay against the API', () => {
  // Sample course (server/db/seeds/content/90).
  const REAL_COURSE_ID = '92bac5fc-a126-52cb-bdc3-5a71b8b1205d';

  type Row = { id: string };
  type CourseProgress = {
    current_lesson_id: string | null;
    current_topic_id: string | null;
    current_section_id: string | null;
    completed_at: string | null;
  };

  test('completing the first lesson again changes nothing', async () => {
    // First lesson in course order (the API returns each list in course order).
    const [firstSection] = await apiFetch<Row[]>(`/v1/sections?courseId=${REAL_COURSE_ID}`);
    const [firstTopic] = await apiFetch<Row[]>(`/v1/topics?sectionId=${firstSection.id}`);
    const [firstLesson] = await apiFetch<Row[]>(`/v1/lessons?topicId=${firstTopic.id}`);

    const complete = () =>
      apiFetch(`/v1/me/lessons/${firstLesson.id}/complete`, {
        method: 'POST',
        body: { localDate: new Date().toISOString().slice(0, 10) },
      });
    /** Every completion of this user (all time). */
    const completions = () =>
      apiFetch<{ lesson_id: string; completed_at: string }[]>(
        `/v1/me/lesson-progress?completed=true&from=2000-01-01T00:00:00.000Z&to=2100-01-01T00:00:00.000Z`
      );
    /**
     * Pointer + completions as of one moment. The completions are read before AND after the
     * pointer: if they differ, a concurrent completion moved the pointer in between, and the
     * snapshot is `null` (not consistent).
     */
    const snapshot = async () => {
      const first = await completions();
      const rows = await apiFetch<CourseProgress[]>(
        `/v1/me/course-progress?courseId=${REAL_COURSE_ID}`
      );
      const last = await completions();
      expect(rows).toHaveLength(1);
      if (JSON.stringify(first) !== JSON.stringify(last)) return null;
      const { current_lesson_id, current_topic_id, current_section_id, completed_at } = rows[0];
      return {
        pointer: { current_lesson_id, current_topic_id, current_section_id, completed_at },
        completions: first,
      };
    };

    // Make sure the lesson is completed, so the next call is a replay.
    await complete();

    // Other specs complete lessons for the same local profile in parallel. A first completion
    // elsewhere may move the pointer, so judge a replay only when nothing else changed
    // around it (retry otherwise).
    for (let attempt = 0; attempt < 5; attempt++) {
      const before = await snapshot();
      if (!before) continue;
      const ownBefore = before.completions.find((c) => c.lesson_id === firstLesson.id);
      expect(ownBefore).toBeDefined();

      await complete(); // the replay

      const after = await snapshot();
      if (!after) continue;
      // The replay never touches its own completion row (no new first completion).
      expect(after.completions.find((c) => c.lesson_id === firstLesson.id)).toEqual(ownBefore);

      if (JSON.stringify(after.completions) !== JSON.stringify(before.completions)) continue;
      // No other completion happened in between: the replay must not move the pointer.
      expect(after.pointer).toEqual(before.pointer);
      return;
    }
    throw new Error(
      'Concurrent completions on the local profile on every attempt; replay not judged'
    );
  });
});
