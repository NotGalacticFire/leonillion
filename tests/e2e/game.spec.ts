import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { FIRST_DISPATCH_V1 } from '../../src/data/editions/first-dispatch-v1.ts';
import { compareSheets, scoreSheet } from '../../src/game/scoring.ts';
import { encodeChallenge } from '../../src/game/challenge.ts';

const SCREENSHOT_DIR =
  '/Users/ravikamdar/.gemini/antigravity/brain/f4910597-d848-4670-a0c7-7764a19cd591/screens';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test.describe('GTA6llion E2E', () => {
  test('1. First screen shows round 1, empty stars, single-line scoring, no answer leaks', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page.getByTestId('prompt')).toBeVisible();
    await expect(page.getByTestId('prompt')).toHaveText(FIRST_DISPATCH_V1.categories[0].prompt);
    await expect(page.getByTestId('header-stars')).toHaveAttribute('data-count', '0');
    await expect(page.getByTestId('start')).toBeVisible();

    // No datalist or leaked answers
    await expect(page.locator('datalist')).toHaveCount(0);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Victor Vance');
    expect(bodyText).not.toContain('Carl Johnson');

    // Scoring explanation fits on one single line
    const lineCheck = await page.getByTestId('scoring-line').evaluate((el) => {
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.3;
      const rect = el.getBoundingClientRect();
      return { height: rect.height, lineHeight };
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
      // Keep input and submit comfortably within the top 400px so mobile keyboards don't cover them
      expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(400);
      expect(submitBox!.y + submitBox!.height).toBeLessThanOrEqual(400);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-round.png') });
    }

    const t1 = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    await page.waitForTimeout(1100);
    const t2 = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    expect(t2).toBeLessThan(t1);
    await assertNoHorizontalOverflow(page);
  });

  test('3. Alias scoring, invalid guess retry preserving text, and star-earning reveal', async ({
    browser,
    page,
  }, testInfo) => {
    await page.goto('/');
    await page.getByTestId('start').click();

    // Invalid / out-of-scope guess preserves text and shows feedback
    await page.getByTestId('guess-input').fill('Ryder');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('feedback')).toBeVisible();
    await expect(page.getByTestId('feedback')).toContainText(/not a lead/i);
    await expect(page.getByTestId('guess-input')).toHaveValue('Ryder');

    // Alias with spaces and punctuation scores correctly
    await page.getByTestId('guess-input').fill('  c.j. ');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('reveal')).toBeVisible();
    await expect(page.getByTestId('reveal-name')).toHaveText('Carl Johnson');
    await expect(page.getByTestId('reveal-tier')).toContainText(/Familiar/i);
    await expect(page.getByTestId('reveal-points')).toContainText('+25');

    // Round 2: invalid guess then alias "kdst"
    await page.getByTestId('next').click();
    await page.getByTestId('guess-input').fill('Not A Station');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('feedback')).toContainText(/isn't on this sheet/i);
    await expect(page.getByTestId('guess-input')).toHaveValue('Not A Station');

    await page.getByTestId('guess-input').fill('kdst');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('reveal-name')).toHaveText('K-DST');

    // Fresh context for star-earning Deep Cut reveal ("vic vance")
    const starCtx = await browser.newContext({
      viewport: page.viewportSize() ?? { width: 390, height: 844 },
    });
    const starPage = await starCtx.newPage();
    await starPage.goto('/');
    await starPage.getByTestId('start').click();
    await starPage.getByTestId('guess-input').fill('vic vance');
    await starPage.getByTestId('submit').click();

    await expect(starPage.getByTestId('reveal-name')).toHaveText('Victor Vance');
    await expect(starPage.getByTestId('reveal-tier')).toContainText(/Deep Cut/i);
    await expect(starPage.getByTestId('reveal-points')).toContainText('+75');
    await expect(starPage.getByTestId('star-stamp')).toBeVisible();
    await expect(starPage.getByTestId('header-stars')).toHaveAttribute('data-count', '1');
    await assertNoHorizontalOverflow(starPage);

    if (testInfo.project.name === 'phone') {
      await starPage.waitForTimeout(450); // let stamp settle
      await starPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-star-reveal.png') });
    }
    await starCtx.close();
  });

  test('4. Skip locks round with 0 pts and reveals memorable answer', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('start').click();
    await page.getByTestId('skip').click();

    const missAns = FIRST_DISPATCH_V1.categories[0].answers.find(
      (a) => a.id === FIRST_DISPATCH_V1.categories[0].missRevealId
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

    // Wait 1.5s more: still on same reveal, single result in localStorage, no auto-start
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('reveal')).toBeVisible();
    const roundsCount = await page.evaluate((edId) => {
      const raw = window.localStorage.getItem(`gta6llion:v1:run:${edId}`);
      return raw ? JSON.parse(raw).rounds.length : -1;
    }, FIRST_DISPATCH_V1.id);
    expect(roundsCount).toBe(1);
  });

  test('6. Refresh mid-round preserves real deadline and stays playable', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('start').click();
    await page.waitForTimeout(3000);
    await page.reload();

    const remaining = Number(await page.getByTestId('timer').getAttribute('data-remaining-ms'));
    expect(remaining).toBeGreaterThanOrEqual(14_500);
    expect(remaining).toBeLessThanOrEqual(17_500);

    await page.getByTestId('guess-input').fill('Tommy Vercetti');
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('reveal-name')).toHaveText('Tommy Vercetti');
  });

  test('7, 8, 10, 11. Full run, share text, clean-context friend challenge, returning player, no overflow', async ({
    browser,
    page,
  }, testInfo) => {
    // Stub navigator.share in sender context to verify exact share payload
    await page.addInitScript(() => {
      (window as unknown as { __shared?: unknown }).__shared = null;
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data: unknown) => {
          (window as unknown as { __shared?: unknown }).__shared = data;
        },
      });
    });

    const senderPicks: (string | null)[] = [
      'victor-vance', // 75 ★
      'master-sounds', // 100 ★
      'the-big-score', // 25
      'junk-yard', // 100 ★
      null, // skip -> 0
    ];
    const senderExpected = scoreSheet(FIRST_DISPATCH_V1, senderPicks);
    expect(senderExpected.total).toBe(300);
    expect(senderExpected.stars).toBe(3);

    await page.goto('/');
    await page.getByTestId('start').click();

    for (let i = 0; i < senderPicks.length; i++) {
      const pick = senderPicks[i];
      if (pick) {
        const ans = FIRST_DISPATCH_V1.categories[i].answers.find((a) => a.id === pick)!;
        await page.getByTestId('guess-input').fill(ans.name);
        await page.getByTestId('submit').click();
      } else {
        await page.getByTestId('skip').click();
      }
      await expect(page.getByTestId('reveal')).toBeVisible();
      await page.getByTestId('next').click();
    }

    await expect(page.getByTestId('slip')).toBeVisible();
    await expect(page.getByTestId('slip-total')).toHaveText('300/500');
    await expect(page.getByTestId('slip-stars')).toHaveAttribute('data-count', '3');
    await assertNoHorizontalOverflow(page);
    if (testInfo.project.name === 'phone') {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'phone-slip.png'), fullPage: true });
    }

    await page.getByTestId('challenge').click();
    const sharedPayload = await page.evaluate(
      () => (window as unknown as { __shared: { title: string; text: string; url: string } }).__shared
    );
    expect(sharedPayload.text).toBe(
      'GTA6llion · First Dispatch · ★★★☆☆ · 300/500. Beat my sheet.'
    );
    expect(sharedPayload.url).toContain('#c=');

    const shareInputVal = await page.getByTestId('share-url').inputValue();
    expect(shareInputVal).toBe(sharedPayload.url);

    // 8. Friend opens challenge link in a completely clean browser context
    const friendCtx = await browser.newContext({
      viewport: page.viewportSize() ?? { width: 390, height: 844 },
    });
    const friendPage = await friendCtx.newPage();
    await friendPage.goto(sharedPayload.url);

    await expect(friendPage.getByTestId('challenge-target')).toBeVisible();
    await expect(friendPage.getByTestId('challenge-target')).toContainText('300');
    const sealedBody = await friendPage.locator('body').innerText();
    expect(sealedBody).not.toContain('Victor Vance');
    expect(sealedBody).not.toContain('Master Sounds 98.3');
    expect(sealedBody).not.toContain('Junk Yard');

    const friendPicks: (string | null)[] = [
      'victor-vance', // 75 ★ (exact match)
      'k-rose', // 25
      'blitz-play', // 100 ★
      'ocean-beach', // 25
      'kiki-jenkins', // 100 ★
    ];
    const cmpExpected = compareSheets(FIRST_DISPATCH_V1, senderPicks, friendPicks);
    expect(cmpExpected.yours.total).toBe(325);
    expect(cmpExpected.yours.stars).toBe(3);

    await friendPage.getByTestId('start').click();
    for (let i = 0; i < friendPicks.length; i++) {
      const pick = friendPicks[i]!;
      const ans = FIRST_DISPATCH_V1.categories[i].answers.find((a) => a.id === pick)!;
      await friendPage.getByTestId('guess-input').fill(ans.name);
      await friendPage.getByTestId('submit').click();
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
      // On narrow phone, their/your cells stack within each round
      const theirBox = await friendPage.getByTestId('their-cell-0').boundingBox();
      const yourBox = await friendPage.getByTestId('your-cell-0').boundingBox();
      expect(theirBox).not.toBeNull();
      expect(yourBox).not.toBeNull();
      expect(theirBox!.y + theirBox!.height).toBeLessThanOrEqual(yourBox!.y + 1);

      await friendPage.screenshot({
        path: path.join(SCREENSHOT_DIR, 'phone-compare.png'),
        fullPage: true,
      });
    } else {
      await friendPage.screenshot({
        path: path.join(SCREENSHOT_DIR, 'desktop-compare.png'),
        fullPage: true,
      });
    }

    // 10. Returning player opens another valid challenge link -> immediate comparison
    const secondChallengeCode = encodeChallenge(FIRST_DISPATCH_V1.id, [
      'carl-johnson',
      'radio-los-santos',
      'jewel-store-job',
      'ocean-beach',
      'roman-bellic',
    ]);
    await friendPage.goto(`/#c=${secondChallengeCode}`);
    await expect(friendPage.getByTestId('compare')).toBeVisible();
    await expect(friendPage.getByTestId('start')).toHaveCount(0);
    await expect(friendPage.getByTestId('their-total')).toHaveText('125');
    await expect(friendPage.getByTestId('your-total')).toHaveText('325');

    // Going to '/' shows friend's own slip (325/500), keeping personal & challenge state separate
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
      `#c=${btoa('1|first-dispatch-v1|bogus-id|_|_|_|_').replace(/=+$/, '')}`,
      `#c=${btoa('1|first-dispatch-v1|_|_|_|_').replace(/=+$/, '')}`,
      `#c=${btoa('1|first-dispatch-v1|wctr|_|_|_|_').replace(/=+$/, '')}`,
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
});
