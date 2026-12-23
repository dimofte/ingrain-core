import { expect, test, type Locator, type Page } from '@playwright/test';

// Drives the hidden `/test/match` fixture route: four pairs whose card text runs
// from one word to fourteen. Ids pair by number — l1↔r1 … l4↔r4.
const PAIRS = ['1', '2', '3', '4'];

/** The error flash (1000ms) plus a margin. */
const ERROR_FLASH_MS = 1300;
/** Settling time for the reflow spring. */
const REFLOW_MS = 600;

function card(page: Page, id: string): Locator {
  return page.getByTestId(`match-card-${id}`);
}

/** The state MatchCard announces: "Not selected" / "Selected" / "Matched" / … */
async function stateOf(page: Page, id: string): Promise<string> {
  const label = await card(page, id).getAttribute('aria-label');
  return (label ?? '').split('. ').pop() ?? '';
}

async function topOf(page: Page, id: string): Promise<number> {
  const box = await card(page, id).boundingBox();
  return box!.y;
}

async function tryPair(page: Page, left: string, right: string) {
  await card(page, left).click();
  await card(page, right).click();
}

async function solve(page: Page, n: string) {
  await tryPair(page, `l${n}`, `r${n}`);
  await expect(card(page, `l${n}`)).toHaveAttribute('aria-label', /Matched$/);
  await page.waitForTimeout(REFLOW_MS);
}

test.describe('Matching exercise', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/test/match');
    await expect(card(page, 'l1')).toBeVisible({ timeout: 15000 });
  });

  test('shows the hint and an inert Continue', async ({ page }) => {
    await expect(page.getByText('Tap an item, then tap its pair')).toBeVisible();
    await expect(page.getByTestId('matching-continue-button')).toBeDisabled();
  });

  test('selects a card and clears it on a second tap', async ({ page }) => {
    await card(page, 'l2').click();
    expect(await stateOf(page, 'l2')).toBe('Selected');

    await card(page, 'l2').click();
    expect(await stateOf(page, 'l2')).toBe('Not selected');
  });

  test('moves the selection within a column instead of submitting', async ({ page }) => {
    await card(page, 'l1').click();
    await card(page, 'l3').click();

    expect(await stateOf(page, 'l1')).toBe('Not selected');
    expect(await stateOf(page, 'l3')).toBe('Selected');
  });

  test('a wrong pair flashes both cards and locks input', async ({ page }) => {
    await tryPair(page, 'l1', 'r2');

    expect(await stateOf(page, 'l1')).toBe('Incorrect match');
    expect(await stateOf(page, 'r2')).toBe('Incorrect match');

    // Locked: a tap during the flash must not select anything.
    await card(page, 'l3').click();
    expect(await stateOf(page, 'l3')).toBe('Not selected');

    await page.waitForTimeout(ERROR_FLASH_MS);
    expect(await stateOf(page, 'l1')).toBe('Not selected');
    expect(await stateOf(page, 'r2')).toBe('Not selected');
  });

  test('a solved pair ends up on its own row, below the unsolved ones', async ({ page }) => {
    await solve(page, '2');

    const solvedTop = await topOf(page, 'l2');
    expect(Math.abs(solvedTop - (await topOf(page, 'r2')))).toBeLessThan(3);

    for (const n of ['1', '3', '4']) {
      expect(await topOf(page, `l${n}`)).toBeLessThan(solvedTop);
    }
  });

  test('solving every pair activates Continue and scores the screen correct', async ({ page }) => {
    for (const n of PAIRS) await solve(page, n);

    const continueButton = page.getByTestId('matching-continue-button');
    await expect(continueButton).toBeEnabled();
    await continueButton.click();

    await expect(page.getByTestId('match-last-result')).toHaveText('correct');
  });

  test('one mistake is forgiven; the second reddens the dot and loses the screen', async ({
    page,
  }) => {
    const dot = page.getByTestId('progress-dot-0');
    const restingColor = await dot.evaluate((node) => getComputedStyle(node).backgroundColor);

    await tryPair(page, 'l1', 'r2');
    await page.waitForTimeout(ERROR_FLASH_MS);
    await expect(dot).toHaveCSS('background-color', restingColor);

    await tryPair(page, 'l1', 'r3');
    // $accentSoft (#ee8a73) — the same red a completed-incorrect dot uses.
    await expect(dot).toHaveCSS('background-color', 'rgb(238, 138, 115)');
    await page.waitForTimeout(ERROR_FLASH_MS);

    for (const n of PAIRS) await solve(page, n);
    await page.getByTestId('matching-continue-button').click();

    await expect(page.getByTestId('match-last-result')).toHaveText('incorrect');
  });
});
