import { expect, test } from '@playwright/test';
import { apiFetch, apiSignIn } from '../helpers/api';

const hasAuth = !!process.env.E2E_TEST_EMAIL && !!process.env.E2E_TEST_PASSWORD;
test.skip(!hasAuth, 'E2E auth env vars not set');
test.use({ storageState: '.auth/storageState.json' });

// Real seeded content (server/db/seeds/content/01/quests.sql):
//   Quest "Up or down — spot your exit" — countable, target_reps = 3 — is unlocked
//   by completing its lesson "The Window of Tolerance" (theory). The API's lesson
//   completion inserts a user_quests row with status 'available' (first completion
//   only), so the quest appears in the catalog and can be added.
const QUEST_ID = '40ebcf5f-cd2b-5a6c-8a5b-db2202868ec0';
const UNLOCK_LESSON_ID = '0b71dcde-6d38-521e-a36b-3bf54edbb8ee';
const TARGET_REPS = 3;

type QuestAction = 'unarchive' | 'add' | 'undo-rep' | 'pause';

/**
 * Rewind the target quest to a pristine 'available' cycle (status 'available',
 * progress_reps 0) so the test is idempotent — the run below adds and completes the
 * quest, and without this a second run would find it already active/completed and
 * therefore missing from the catalog.
 *
 * The API has no delete for user quests, so we rewind through the same quest actions
 * the app uses instead of a test-only endpoint.
 */
async function resetQuestCycle(token: string): Promise<void> {
  const act = (name: QuestAction) =>
    apiFetch(token, `/v1/me/quests/${QUEST_ID}/${name}`, { method: 'POST' });
  const readRow = async () => {
    const rows = await apiFetch<{ quest_id: string; status: string; progress_reps: number }[]>(
      token,
      '/v1/me/quests'
    );
    return rows.find((row) => row.quest_id === QUEST_ID) ?? null;
  };

  const row = await readRow();
  // No row yet (fresh database) or already pristine — nothing to rewind.
  if (!row || (row.status === 'available' && row.progress_reps === 0)) return;

  if (row.status === 'archived') await act('unarchive'); // -> available
  if (row.status !== 'active') await act('add'); // -> active

  // Both actions above zero a *completed* cycle. A partial one keeps its reps, and
  // `undo-rep` — the only way to clear those — requires an active quest.
  const active = await readRow();
  for (let reps = active?.progress_reps ?? 0; reps > 0; reps--) await act('undo-rep');

  await act('pause'); // active + 0 reps -> available
}

/**
 * Put the test user in the state the UI flow requires: the target quest must be
 * unlocked (status 'available') before it shows up in the catalog. We do that the
 * same way the app does — sign in with the real E2E credentials and complete the
 * unlock lesson through the API, which inserts the user_quests 'available' row.
 */
test.beforeAll(async () => {
  if (!hasAuth) return;

  const { token } = await apiSignIn();
  const localDate = new Date().toISOString().slice(0, 10);
  await apiFetch(token, `/v1/me/lessons/${UNLOCK_LESSON_ID}/complete`, {
    method: 'POST',
    body: { localDate },
  });

  // The unlock row is only inserted on a *first* completion, so on a re-run the quest is
  // still left over from the previous run — rewind it explicitly.
  await resetQuestCycle(token);
});

test.describe('Quests', () => {
  test('add from catalog, log reps on the dashboard, complete', async ({ page }) => {
    // Completing the unlock lesson made the quest catalog non-empty, so the
    // dashboard offers the add-quest entry point.
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByTestId('dashboard-quests')).toBeVisible();
    await expect(page.getByTestId('add-quest-button')).toBeVisible();

    // Open the catalog, expand the target quest's row, add it to practice.
    await page.getByTestId('add-quest-button').click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByTestId('quests-catalog-container')).toBeVisible();
    await expect(page.getByTestId(`quest-row-${QUEST_ID}`)).toBeVisible({ timeout: 15000 });
    await page.getByTestId(`quest-row-${QUEST_ID}`).click();
    // Wait for the add request to land before navigating away.
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes(`/v1/me/quests/${QUEST_ID}/add`) && r.status() < 400
      ),
      page.getByTestId(`quest-row-add-${QUEST_ID}`).click(),
    ]);

    // Navigate back to the dashboard via the app (client-side) so the in-memory
    // cache + post-add refetch apply — a hard reload would rehydrate stale
    // persisted cache (staleTime: Infinity) and race the persist throttle.
    await page.getByTestId('quests-back-button').click();
    const logBtn = page.getByTestId(`quest-log-${QUEST_ID}`);
    await expect(logBtn).toBeVisible({ timeout: 15000 });

    // target_reps = 3 — log three reps; completion reveals the archive action.
    for (let i = 0; i < TARGET_REPS; i++) {
      await logBtn.click();
    }
    await expect(page.getByTestId(`quest-archive-${QUEST_ID}`)).toBeVisible();
  });
});
