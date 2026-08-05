import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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
 * Rewind the target quest to a pristine 'available' cycle (status 'available',
 * progress_reps 0) so the test is idempotent — the run below adds and completes the
 * quest, and without this a second run would find it already active/completed and
 * therefore missing from the catalog.
 *
 * `user_quests` has no DELETE policy (see supabase/schemas/rls-policies.sql), so an
 * authenticated delete is silently a no-op; we rewind through the same authenticated
 * RPCs the app uses instead of adding a test-only SECURITY DEFINER function or a
 * service-role key (neither local `.env.local` nor CI provides one).
 */
async function resetQuestCycle(supabase: SupabaseClient, userId: string): Promise<void> {
  const rpc = async (fn: 'unarchive_quest' | 'add_quest' | 'undo_last_rep' | 'pause_quest') => {
    const { error } = await supabase.rpc(fn, { p_user_id: userId, p_quest_id: QUEST_ID });
    if (error) throw new Error(`Quest test setup: ${fn} RPC failed: ${error.message}`);
  };
  const readRow = async () => {
    const { data, error } = await supabase
      .from('user_quests')
      .select('status, progress_reps')
      .eq('user_id', userId)
      .eq('quest_id', QUEST_ID)
      .maybeSingle();
    if (error) throw new Error(`Quest test setup: reading user_quests failed: ${error.message}`);
    return data as { status: string; progress_reps: number } | null;
  };

  const row = await readRow();
  // No row yet (fresh database) or already pristine — nothing to rewind.
  if (!row || (row.status === 'available' && row.progress_reps === 0)) return;

  if (row.status === 'archived') await rpc('unarchive_quest'); // -> available
  if (row.status !== 'active') await rpc('add_quest'); // -> active

  // Both RPCs above zero a *completed* cycle. A partial one keeps its reps, and
  // `undo_last_rep` — the only way to clear those — requires an active quest.
  const active = await readRow();
  for (let reps = active?.progress_reps ?? 0; reps > 0; reps--) await rpc('undo_last_rep');

  await rpc('pause_quest'); // active + 0 reps -> available
}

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
  // Captcha is enabled project-wide; local/CI use Turnstile's always-passing test secret,
  // which accepts any token. See e2e/global-setup.ts.
  const { data, error } = await supabase.auth.signInWithPassword({
    email: process.env.E2E_TEST_EMAIL as string,
    password: process.env.E2E_TEST_PASSWORD as string,
    options: { captchaToken: 'e2e-bypass' },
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

  // The trigger only inserts on a *first* completion, so on a re-run the quest is
  // still left over from the previous run — rewind it explicitly.
  await resetQuestCycle(supabase, data.session.user.id);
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
