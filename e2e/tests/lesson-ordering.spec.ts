import { expect, test, type Page } from '@playwright/test';

// Drives the hidden `/ordering-test` fixture route: five steps of a self-soothing
// break, fully authored (an error piece on every item from the second onward,
// plus a completion line). Ids are p1..p5 in correct order.
const CORRECT = ['p1', 'p2', 'p3', 'p4', 'p5'];

const COMPLETION_LINE =
  'The naming and the returning are what keep a break from reading as walking out.';

async function currentOrder(page: Page): Promise<string[]> {
  const cards = await page.locator('[data-testid^="ordering-card-"]').all();
  const rows: { id: string; y: number }[] = [];
  for (const card of cards) {
    const id = (await card.getAttribute('data-testid'))!.replace('ordering-card-', '');
    const box = (await card.boundingBox())!;
    rows.push({ id, y: box.y });
  }
  return rows.sort((a, b) => a.y - b.y).map((row) => row.id);
}

/** Drag `id` so its centre lands on the current centre of `targetId`. */
async function dragOnto(page: Page, id: string, targetId: string) {
  const source = (await page.getByTestId(`ordering-card-${id}`).boundingBox())!;
  const target = (await page.getByTestId(`ordering-card-${targetId}`).boundingBox())!;

  const x = source.x + source.width / 2;
  const startY = source.y + source.height / 2;
  const endY = target.y + target.height / 2;

  await page.mouse.move(x, startY);
  await page.mouse.down();
  // Gesture Handler activates on movement, not on a single jump.
  await page.mouse.move(x, startY + (endY > startY ? 6 : -6), { steps: 4 });
  await page.mouse.move(x, endY, { steps: 24 });
  await page.mouse.up();
  // Let the springs settle: a drag started while rows are still moving reads
  // stale positions.
  await page.waitForTimeout(700);
}

/**
 * Drag cards until the on-screen order matches `wanted`, one slot at a time.
 * Single-slot moves keep every drop far from the midpoint between two slots,
 * which is where a pixel of spring overshoot could tip it either way.
 */
async function arrange(page: Page, wanted: string[]) {
  for (let slot = 0; slot < wanted.length; slot++) {
    const id = wanted[slot];
    for (;;) {
      const order = await currentOrder(page);
      const at = order.indexOf(id);
      if (at === slot) break;
      expect(at).toBeGreaterThan(slot);
      await dragOnto(page, id, order[at - 1]);
      expect((await currentOrder(page)).indexOf(id)).toBe(at - 1);
    }
  }
}

test.describe('Ordering exercise', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/ordering-test');
    await expect(page.getByTestId('ordering-card-p1')).toBeVisible({ timeout: 15000 });
  });

  test('starts shuffled, never in the correct order', async ({ page }) => {
    expect(await currentOrder(page)).not.toEqual(CORRECT);
    await expect(page.getByText('Drag the steps into the right order')).toBeVisible();
  });

  test('drag reorders the stack', async ({ page }) => {
    const before = await currentOrder(page);
    await dragOnto(page, before[3], before[0]);

    const after = await currentOrder(page);
    expect(after).not.toEqual(before);
    expect(after[0]).toBe(before[3]);
    expect([...after].sort()).toEqual([...before].sort());
  });

  test('correct order shows the completion line', async ({ page }) => {
    await arrange(page, CORRECT);
    await page.getByTestId('ordering-check-button').click();

    await expect(page.getByTestId('ordering-feedback')).toBeVisible();
    await expect(page.getByText(COMPLETION_LINE)).toBeVisible();
    await expect(page.getByTestId('ordering-note-0')).toHaveCount(0);
  });

  test('a wrong order shows only the fired notes, never the correct order', async ({ page }) => {
    // 1,2,4,5,3 flips exactly one seam: p4 sits before p3.
    await arrange(page, ['p1', 'p2', 'p4', 'p5', 'p3']);
    await page.getByTestId('ordering-check-button').click();

    await expect(page.getByTestId('ordering-feedback')).toBeVisible();
    await expect(page.getByTestId('ordering-note-0')).toContainText(
      "Rehearsing the fight isn't a break."
    );
    await expect(page.getByTestId('ordering-note-1')).toHaveCount(0);
    // The old correct-order dump is gone for good.
    await expect(page.getByText('The correct order is:')).toHaveCount(0);
    await expect(page.getByText(COMPLETION_LINE)).toHaveCount(0);
  });
});
