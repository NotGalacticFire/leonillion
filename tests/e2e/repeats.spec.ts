import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { SCHEDULE_V3_FROM, addDaysIso, buildDailyEdition, buildViDailyEdition } from '../../src/data/editions/index.ts';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || path.resolve('test-results/screens');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// A no-repeat-schedule day: with today's bundled bank every slot is a disclosed replay.
const DAY = addDaysIso(SCHEDULE_V3_FROM, 1);
const ALL = buildDailyEdition(DAY);
const VI = buildViDailyEdition(DAY);

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test.describe('Repeat disclosure', () => {
  test('daily replays are announced and tagged in both daily modes', async ({ page }, testInfo) => {
    expect(ALL.replays?.length ?? 0).toBeGreaterThan(0);
    await page.clock.install({ time: new Date(`${DAY}T12:00:00Z`) });
    await page.goto('/');
    await expect(page.getByTestId('prompt')).toHaveText(ALL.categories[0].prompt);
    const note = page.getByTestId('daily-replays');
    await expect(note).toBeVisible();
    await expect(note).toContainText(`${ALL.replays!.length} of today's 5 categories already ran`);
    if (ALL.replays!.includes(ALL.categories[0].id)) await expect(page.getByTestId('replay-tag')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${testInfo.project.name}-daily-replays.png`), fullPage: true, animations: 'disabled' });

    // GTA VI Only mode discloses its own replays.
    await page.getByTestId('mode-gta6').click();
    await expect(page.getByTestId('prompt')).toHaveText(VI.categories[0].prompt);
    if (VI.replays?.length) await expect(page.getByTestId('daily-replays')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Back to All GTA: the round itself carries the tag too.
    await page.getByTestId('mode-all-gta').click();
    await expect(page.getByTestId('prompt')).toHaveText(ALL.categories[0].prompt);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByTestId('start').click();
    await expect(page.getByTestId('guess-input')).toBeVisible();
    if (ALL.replays!.includes(ALL.categories[0].id)) await expect(page.getByTestId('replay-tag')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${testInfo.project.name}-daily-replay-round.png`), fullPage: true, animations: 'disabled' });
  });

  test('Infinite exhaustion says how many are repeats; no supply promise', async ({ page }, testInfo) => {
    await page.clock.install({ time: new Date(`${DAY}T12:00:00Z`) });
    const email = `repeats-${testInfo.project.name}-${Date.now()}@example.com`;
    await page.goto('/');
    await page.getByTestId('mode-infinite').click();
    await page.getByTestId('signin-to-buy').click();
    await page.getByTestId('login-email').fill(email);
    await page.getByTestId('send-login-link').click();
    await page.getByTestId('dev-login-link').click();
    await expect(page.getByTestId('account-email')).toHaveText(email);
    await page.getByTestId('buy-infinite').click();
    await page.waitForURL((u) => !u.search.includes('checkout'));
    await expect(page.getByTestId('infinite-home')).toBeVisible();
    await expect(page.getByTestId('infinite-home')).not.toContainText(/new ones (arrive|are added)/i);
    await expect(page.getByTestId('inf-filter-gta6')).toHaveAttribute('aria-pressed', 'true');

    // Use up the GTA VI pool through the real API (same session), then deal in the UI.
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const set = await page.evaluate(async () => {
        const r = await fetch('/api/infinite/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ filter: 'gta6' }) });
        const body = (await r.json()) as { set: { reshuffled: boolean; categories: { id: string }[] } };
        return body.set;
      });
      if (set.reshuffled) break;
      for (const c of set.categories) {
        expect(seen.has(c.id), `${c.id} repeated before exhaustion`).toBe(false);
        seen.add(c.id);
      }
    }
    // The Worker uses the real date: upcoming first daily runs stay reserved, so >= 2 full fresh sets.
    expect(seen.size).toBeGreaterThanOrEqual(10);
    await page.getByTestId('infinite-deal').click();
    const note = page.getByTestId('inf-reshuffled');
    await expect(note).toBeVisible();
    await expect(note).toContainText(/repeat/i);
    await expect(note).not.toContainText(/never repeat|new ones (arrive|are added)/i);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${testInfo.project.name}-infinite-exhausted.png`), fullPage: true, animations: 'disabled' });
  });
});
