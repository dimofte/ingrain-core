import { expect, test } from '@playwright/test';

const hasAuth = !!process.env.E2E_TEST_EMAIL && !!process.env.E2E_TEST_PASSWORD;
test.skip(!hasAuth, 'E2E auth env vars not set');
test.use({ storageState: '.auth/storageState.json' });

// Seeded quest ids (supabase/seeds/quests.sql), unlocked for the test user.
const COUNTABLE = '11111111-1111-4111-8111-111111111111';

test.describe('Quests', () => {
  test('add from catalog, log reps on the dashboard, complete', async ({ page }) => {
    // Dashboard loads with the unlock badge (2 seeded quests unseen).
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByTestId('dashboard-quests')).toBeVisible();
    await expect(page.getByTestId('add-quest-button')).toBeVisible();

    // Open the catalog, expand the countable quest's row, add it to practice.
    await page.getByTestId('add-quest-button').click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByTestId('quests-catalog-container')).toBeVisible();
    await page.getByTestId(`quest-row-${COUNTABLE}`).click();
    // Wait for the add_quest RPC to land before navigating away.
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/rpc/add_quest') && r.status() < 400),
      page.getByTestId(`quest-row-add-${COUNTABLE}`).click(),
    ]);

    // Navigate back to the dashboard via the app (client-side) so the in-memory
    // cache + post-add refetch apply — a hard reload would rehydrate stale
    // persisted cache (staleTime: Infinity) and race the persist throttle.
    await page.getByTestId('quests-back-button').click();
    const logBtn = page.getByTestId(`quest-log-${COUNTABLE}`);
    await expect(logBtn).toBeVisible({ timeout: 15000 });

    // target_reps = 3 — log three reps; completion reveals the archive (trash) action.
    for (let i = 0; i < 3; i++) {
      await logBtn.click();
    }
    await expect(page.getByTestId(`quest-archive-${COUNTABLE}`)).toBeVisible();
  });
});
