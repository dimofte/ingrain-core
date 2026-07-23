import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';

const hasAuth = !!process.env.E2E_TEST_EMAIL && !!process.env.E2E_TEST_PASSWORD;
test.skip(!hasAuth, 'E2E auth env vars not set');
test.use({ storageState: '.auth/storageState.json' });

// Real seeded content (supabase/seeds/content/01/quests.sql):
//   Quest "Up or down — spot your exit" — countable, target_reps = 3 — is unlocked
//   by completing its lesson "The Window of Tolerance" (theory). Completing that
//   lesson fires public.on_lesson_completed, which inserts a user_quests row with
//   status 'available' so the quest appears in the catalog and can be added.
const QUEST_ID = '40ebcf5f-cd2b-5a6c-8a5b-db2202868ec0';
const UNLOCK_LESSON_ID = '0b71dcde-6d38-521e-a36b-3bf54edbb8ee';
const TARGET_REPS = 3;

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Put the test user in the state the UI flow requires: the target quest must be
 * unlocked (status 'available') before it shows up in the catalog. We do that the
 * same way the app does — sign in with the real E2E credentials and call the
 * `complete_lesson` RPC for the unlock lesson with the authenticated session. The
 * server-side trigger then inserts the user_quests 'available' row.
 */
test.beforeAll(async () => {
  if (!hasAuth || !SUPABASE_URL || !SUPABASE_ANON_KEY) return;

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: process.env.E2E_TEST_EMAIL as string,
    password: process.env.E2E_TEST_PASSWORD as string,
  });
  if (error || !data.session) {
    throw new Error(`Quest test setup: sign-in failed: ${error?.message ?? 'no session'}`);
  }

  const localDate = new Date().toISOString().slice(0, 10);
  const { error: rpcError } = await supabase.rpc('complete_lesson', {
    p_user_id: data.session.user.id,
    p_lesson_id: UNLOCK_LESSON_ID,
    p_local_date: localDate,
  });
  if (rpcError) {
    throw new Error(`Quest test setup: complete_lesson RPC failed: ${rpcError.message}`);
  }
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
    // Wait for the add_quest RPC to land before navigating away.
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/rpc/add_quest') && r.status() < 400),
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
