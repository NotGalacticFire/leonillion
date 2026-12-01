import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { buildDailyEdition, LAUNCH_DATE } from '../../src/data/editions/index.ts';
import { compareSheets, scoreSheet } from '../../src/game/scoring.ts';
import { encodeChallenge } from '../../src/game/challenge.ts';

const SCREENSHOT_DIR =
  '/Users/ravikamdar/.gemini/antigravity/brain/f4910597-d848-4670-a0c7-7764a19cd591/screens';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const DAY_ONE = buildDailyEdition(LAUNCH_DATE);

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test.describe('Leonillion E2E', () => {
  test('1. First screen shows Leonillion branding, round 1, empty stars, single-line scoring, no leaks', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Leonillion/i);
    await expect(page.locator('.wordmark')).toHaveText('LEONILLION');
    await expect(page.getByTestId('prompt')).toHaveText(DAY_ONE.categories[0].prompt);
    await expect(page.getByTestId('header-stars')).toHaveAttribute('data-count', '0');
    await expect(page.getByTestId('start')).toBeVisible();

    await expect(page.locator('datalist')).toHaveCount(0);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Victor Vance');
    expect(bodyText).not.toContain('Mount Kalaga');

    const lineCheck = await page.getByTestId('scoring-line').evaluate((el) => {
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.3;
      return { height: el.getBoundingClientRect().height, lineHeight };
    });
    expect(lineCheck.height).toBeLessThan(lineCheck.lineHeight * 1.6);

    await assertNoHorizontalOverflow(page);

    if (testInfo.project.name === 'phone') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-first.png') });
    }
  });

  test('2. Start focuses input synchronously, stays above phone keyboard, and countdown decreases', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await page.getByTestId('start').click();

    const input = page.getByTestId('guess-input');
    const submit = page.getByTestId('submit');
    await expect(input).toBeVisible();
    await expect(input).toBeFocused();

    if (testInfo.project.name === 'phone') {
      const inputBox = await input.boundingBox();
      const submitBox = await submit.boundingBox();
      expect(inputBox).not.toBeNull();
      expect(submitBox).not.toBeNull();
      expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(410);
      expect(submitBox!.y + submitBox!.height).toBeLessThanOrEqual(410);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-round.png') });
    }

    const t1 = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    await page.waitForTimeout(1100);
    const t2 = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    expect(t2).toBeLessThan(t1);
    await assertNoHorizontalOverflow(page);
  });

  test('3. Alias scoring, invalid retry, GTA VI Leonida category, and Leonida Heat Run animation', async ({
    browser,
    page,
  }, testInfo) => {
    await page.goto('/');
    await page.getByTestId('start').click();

    // Invalid / out-of-scope guess preserves text and shows feedback
    await page.getByTestId('guess-input').fill('Ryder');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('feedback')).toContainText(/not a lead/i);
    await expect(page.getByTestId('guess-input')).toHaveValue('Ryder');

    // Alias with spaces/punctuation triggers Heat Run and lands on Reveal
    await page.getByTestId('guess-input').fill('  c.j. ');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('heat-run')).toBeVisible();
    // Wait for Heat Run to finish naturally into Reveal
    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal-name')).toHaveText('Carl Johnson');
    await expect(page.getByTestId('reveal-tier')).toContainText(/Familiar/i);
    await expect(page.getByTestId('reveal-points')).toContainText('+25');
    await expect(page.getByTestId('live-score')).toHaveText('25');

    // Round 2 is the GTA VI–only category ("Welcome to Leonida")
    await page.getByTestId('next').click();
    await expect(page.getByTestId('era-badge')).toContainText('GTA VI');
    await page.getByTestId('guess-input').fill('Miami');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('feedback')).toContainText(/Leonida/i);
    await expect(page.getByTestId('guess-input')).toHaveValue('Miami');

    // Answer with GTA VI Legendary region and tap Heat Run to skip immediately
    await page.getByTestId('guess-input').fill('mt kalaga');
    await page.getByTestId('submit').click();
    const heatCard = page.getByTestId('heat-run');
    await expect(heatCard).toBeVisible();
    if (testInfo.project.name === 'phone') {
      await page.waitForTimeout(850); // capture mid-run with chopper heat active!
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-heat-run.png') });
    }
    await heatCard.click(); // instant skip to reveal!
    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal-name')).toHaveText('Mount Kalaga National Park');
    await expect(page.getByTestId('reveal-tier')).toContainText(/Legendary/i);
    await expect(page.getByTestId('reveal-points')).toContainText('+100');
    await expect(page.getByTestId('star-stamp')).toBeVisible();
    await expect(page.getByTestId('header-stars')).toHaveAttribute('data-count', '1');
    await expect(page.getByTestId('live-score')).toHaveText('125');

    // Fresh context for Deep Cut star reveal screenshot ("vic vance")
    const starCtx = await browser.newContext({
      viewport: page.viewportSize() ?? { width: 390, height: 844 },
    });
    const starPage = await starCtx.newPage();
    await starPage.goto('/');
    await starPage.getByTestId('start').click();
    await starPage.getByTestId('guess-input').fill('vic vance');
    await starPage.getByTestId('submit').click();
    await expect(starPage.getByTestId('reveal')).toBeVisible();
    await expect(starPage.getByTestId('reveal-name')).toHaveText('Victor Vance');
    await expect(starPage.getByTestId('reveal-points')).toContainText('+75');
    await expect(starPage.getByTestId('star-stamp')).toBeVisible();
    await assertNoHorizontalOverflow(starPage);

    if (testInfo.project.name === 'phone') {
      await starPage.waitForTimeout(450);
      await starPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-star-reveal.png') });
    }
    await starCtx.close();
  });

  test('4. Skip locks round with 0 pts and reveals memorable answer', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('start').click();
    await page.getByTestId('skip').click();

    const missAns = DAY_ONE.categories[0].answers.find(
      (a) => a.id === DAY_ONE.categories[0].missRevealId
    )!;
    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal-points')).toContainText('0');
    await expect(page.getByTestId('reveal-name')).toHaveText(missAns.name);
  });

  test('5. Timeout locks round once at deadline with no auto-advance', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('start').click();
    await page.waitForTimeout(21_000);

    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal')).toContainText("Time's up");
    await expect(page.getByTestId('reveal-points')).toContainText('0');

    await page.waitForTimeout(1500);
    await expect(page.getByTestId('reveal')).toBeVisible();
    const roundsCount = await page.evaluate((edId) => {
      const raw = window.localStorage.getItem(`leonillion:v2:run:${edId}`);
      return raw ? JSON.parse(raw).rounds.length : -1;
    }, DAY_ONE.id);
    expect(roundsCount).toBe(1);
  });

  test('6. Refresh mid-round preserves deadline and restores via cookie even if localStorage cleared', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByTestId('start').click();
    await page.waitForTimeout(3000);

    // Clear localStorage completely to prove cookie persistence restores active round!
    const cookieStr = await page.evaluate(() => {
      window.localStorage.clear();
      return document.cookie;
    });
    expect(cookieStr).toContain('leonillion_run=');

    await page.reload();
    const remaining = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    expect(remaining).toBeGreaterThanOrEqual(14_500);
    expect(remaining).toBeLessThanOrEqual(17_500);

    await page.getByTestId('guess-input').fill('Tommy Vercetti');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal-name')).toHaveText('Tommy Vercetti');
  });

  test('7, 8, 10, 11. Full run, Leonillion share text, friend challenge, cookie restore, returning player', async ({
    browser,
    page,
  }, testInfo) => {
    await page.addInitScript(() => {
      (window as unknown as { __shared?: unknown }).__shared = null;
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data: unknown) => {
          (window as unknown as { __shared?: unknown }).__shared = data;
        },
      });
    });

    // R1 victor-vance (75★), R2 mount-kalaga (100★), R3 k-rose (25), R4 blitz-play (100★), R5 skip (0) = 300/500, 3★
    const senderPicks: (string | null)[] = [
      'victor-vance',
      'mount-kalaga',
      'k-rose',
      'blitz-play',
      null,
    ];
    const senderExpected = scoreSheet(DAY_ONE, senderPicks);
    expect(senderExpected.total).toBe(300);
    expect(senderExpected.stars).toBe(3);

    await page.goto('/');
    await page.getByTestId('start').click();

    for (let i = 0; i < senderPicks.length; i++) {
      const pick = senderPicks[i];
      if (pick) {
        const ans = DAY_ONE.categories[i].answers.find((a) => a.id === pick)!;
        await page.getByTestId('guess-input').fill(ans.name);
        await page.getByTestId('submit').click();
        // Tap Heat Run to breeze through fast in automated loop
        const hr = page.getByTestId('heat-run');
        if (await hr.isVisible().catch(() => false)) {
          await hr.click();
        }
      } else {
        await page.getByTestId('skip').click();
      }
      await expect(page.getByTestId('reveal')).toBeVisible();
      await page.getByTestId('next').click();
    }

    await expect(page.getByTestId('slip')).toBeVisible();
    await expect(page.getByTestId('slip-total')).toHaveText('300/500');
    await expect(page.getByTestId('slip-stars')).toHaveAttribute('data-count', '3');
    await expect(page.getByTestId('next-dispatch-timer')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
    await expect(page.getByTestId('stats-bar')).toContainText('STREAK 1d');
    await assertNoHorizontalOverflow(page);

    if (testInfo.project.name === 'phone') {
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-slip.png'), fullPage: true });
    }

    // Verify completed stats cookie exists
    const cookiesAfterRun = await page.evaluate(() => document.cookie);
    expect(cookiesAfterRun).toContain('leonillion_stats=');

    await page.getByTestId('challenge').click();
    const sharedPayload = await page.evaluate(
      () => (window as unknown as { __shared: { title: string; text: string; url: string } }).__shared
    );
    expect(sharedPayload.title).toBe('Leonillion');
    expect(sharedPayload.text).toBe(
      'Leonillion · First Dispatch · ★★★☆☆ · 300/500. Beat my sheet.'
    );
    expect(sharedPayload.url).toContain('#c=');

    // Friend opens challenge link in clean browser context
    const friendCtx = await browser.newContext({
      viewport: page.viewportSize() ?? { width: 390, height: 844 },
    });
    const friendPage = await friendCtx.newPage();
    await friendPage.goto(sharedPayload.url);

    await expect(friendPage.getByTestId('challenge-target')).toContainText('300');
    const sealedBody = await friendPage.locator('body').innerText();
    expect(sealedBody).not.toContain('Victor Vance');
    expect(sealedBody).not.toContain('Mount Kalaga');

    // R1 victor-vance (75★ match), R2 vice-city-vi (25), R3 master-sounds (100★), R4 the-big-score (25), R5 kiki-jenkins (100★) = 325/500, 3★
    const friendPicks: (string | null)[] = [
      'victor-vance',
      'vice-city-vi',
      'master-sounds',
      'the-big-score',
      'kiki-jenkins',
    ];
    const cmpExpected = compareSheets(DAY_ONE, senderPicks, friendPicks);
    expect(cmpExpected.yours.total).toBe(325);

    await friendPage.getByTestId('start').click();
    for (let i = 0; i < friendPicks.length; i++) {
      const pick = friendPicks[i]!;
      const ans = DAY_ONE.categories[i].answers.find((a) => a.id === pick)!;
      await friendPage.getByTestId('guess-input').fill(ans.name);
      await friendPage.getByTestId('submit').click();
      const hr = friendPage.getByTestId('heat-run');
      if (await hr.isVisible().catch(() => false)) {
        await hr.click();
      }
      await expect(friendPage.getByTestId('reveal')).toBeVisible();
      await friendPage.getByTestId('next').click();
    }

    await expect(friendPage.getByTestId('compare')).toBeVisible();
    await expect(friendPage.getByTestId('their-total')).toHaveText(String(cmpExpected.theirs.total));
    await expect(friendPage.getByTestId('your-total')).toHaveText(String(cmpExpected.yours.total));
    await expect(friendPage.getByTestId('compare-round-0')).toHaveAttribute('data-match', 'true');
    await expect(
      friendPage.getByTestId(`compare-round-${cmpExpected.biggestSwingIndex}`)
    ).toHaveAttribute('data-swing', 'true');
    await assertNoHorizontalOverflow(friendPage);

    if (testInfo.project.name === 'phone') {
      await friendPage.waitForTimeout(750);
      const theirBox = await friendPage.getByTestId('their-cell-0').boundingBox();
      const yourBox = await friendPage.getByTestId('your-cell-0').boundingBox();
      expect(theirBox!.y + theirBox!.height).toBeLessThanOrEqual(yourBox!.y + 1);
      await friendPage.screenshot({
        path: path.join(SCREENSHOT_DIR, 'phone-compare.png'),
        fullPage: true,
      });
    } else {
      await friendPage.waitForTimeout(750);
      await friendPage.screenshot({
        path: path.join(SCREENSHOT_DIR, 'desktop-compare.png'),
        fullPage: true,
      });
    }

    // Returning player opens another valid challenge link -> immediate comparison
    const secondChallengeCode = encodeChallenge(DAY_ONE.id, [
      'carl-johnson',
      'vice-city-vi',
      'radio-los-santos',
      'jewel-store-job',
      'roman-bellic',
    ]);
    await friendPage.goto(`/#c=${secondChallengeCode}`);
    await expect(friendPage.getByTestId('compare')).toBeVisible();
    await expect(friendPage.getByTestId('start')).toHaveCount(0);
    await expect(friendPage.getByTestId('their-total')).toHaveText('125');
    await expect(friendPage.getByTestId('your-total')).toHaveText('325');

    // Going to '/' shows friend's own slip (325/500)
    await friendPage.goto('/');
    await expect(friendPage.getByTestId('slip')).toBeVisible();
    await expect(friendPage.getByTestId('slip-total')).toHaveText('325/500');

    await friendCtx.close();
  });

  test('9. Malformed challenge links show recovery screen and return to normal game', async ({
    page,
  }) => {
    const badHashes = [
      '#c=%%%',
      '#c=abc',
      `#c=${btoa('1|nope-v9|_|_|_|_|_').replace(/=+$/, '')}`,
      `#c=${btoa('1|daily-2026-12-01|bogus-id|_|_|_|_').replace(/=+$/, '')}`,
      `#c=${btoa('1|daily-2026-12-01|_|_|_|_').replace(/=+$/, '')}`,
      `#c=${btoa('1|daily-2026-12-01|wctr|_|_|_|_').replace(/=+$/, '')}`,
    ];

    for (const hash of badHashes) {
      await page.goto(`/${hash}`);
      await expect(page.getByTestId('invalid-link')).toBeVisible();
      await assertNoHorizontalOverflow(page);
    }

    await page.getByTestId('play-dispatch').click();
    await expect(page.getByTestId('start')).toBeVisible();
    expect(page.url()).not.toContain('#c=');
  });

  test('12. Auto-updates automatically on the next calendar day (Dispatch #002)', async ({
    browser,
  }) => {
    const tomorrow = buildDailyEdition('2026-12-02');
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.clock.install({ time: new Date('2026-12-02T12:00:00') });

    await page.goto('/');
    await expect(page.getByTestId('edition-chip')).toContainText('DISPATCH #002');
    await expect(page.getByTestId('prompt')).toHaveText(tomorrow.categories[0].prompt);
    expect(tomorrow.categories[0].prompt).not.toBe(DAY_ONE.categories[0].prompt);
    await ctx.close();
  });
});
