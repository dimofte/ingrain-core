import { expect, test, type Page } from '@playwright/test';

/**
 * Houseplant Basics against the real API: nothing is mocked. These specs share one local
 * profile with specs that run in parallel, so they check what stays true for any progress.
 */
const FIRST_LESSON = '965b645e-c154-5bb3-9144-a9996a92e8a8';

async function finishPrimer(page: Page) {
  const complete = page.getByTestId('lesson-complete-sheet');
  while (!(await complete.isVisible())) {
    const next = page.getByTestId('info-continue-button');
    while (!(await next.isEnabled())) await page.getByTestId('info-screen-pressable').click();
    await next.click();
    await page.waitForTimeout(300);
  }
}

test('opens without a sign-in, finishes a lesson and lists the course', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 15000 });

  await page.goto(`/lessons/${FIRST_LESSON}`);
  await expect(page.getByTestId('lesson-content-container')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Light is food')).toBeVisible();

  const saved = page.waitForResponse((r) => r.url().endsWith(`/${FIRST_LESSON}/complete`));
  await finishPrimer(page);
  expect((await saved).status()).toBeLessThan(300);

  await page.goto('/lessons');
  await expect(page.getByTestId('lesson-list-container')).toContainText('Houseplant Basics');
  await expect(page.getByTestId('lesson-list-container')).toContainText('Watering Well');
});

test('talks to the app and its API only, and loads its own fonts', async ({ page }) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));

  await page.goto('/');
  await expect(page.getByTestId('dashboard-container')).toBeVisible({ timeout: 15000 });
  await page.waitForLoadState('networkidle');

  const allowed = [
    new URL(page.url()).origin,
    process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
  ];
  const remote = [...origins].filter((o) => /^https?:/.test(o) && !allowed.includes(o));
  expect(remote).toEqual([]);

  // The browser loads a font only when it draws text with it, so wait for both.
  const loadedFonts = () =>
    page.evaluate(() => {
      const families: string[] = [];
      document.fonts.forEach((font) => {
        if (font.status === 'loaded') families.push(font.family);
      });
      return families.join();
    });
  await expect.poll(loadedFonts).toContain('Inter');
  await expect.poll(loadedFonts).toContain('Newsreader');
});
