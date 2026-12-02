import { INFINITE_PRICE_LABEL } from '../config/monetization.ts';
import type { AccountState } from '../account/client.ts';
import { ALL_CATEGORIES } from '../data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../data/categories/infinite.ts';

const countAnswers = (cats: { answers: unknown[] }[]) => cats.reduce((n, c) => n + c.answers.length, 0);
import {
  escapeHtml,
  renderFooter,
  renderModeBar,
  renderMuteButton,
  renderWordmark,
} from './shared.ts';

export interface PaywallRenderOpts {
  muted: boolean;
  account: AccountState;
  busy: boolean;
  error: string;
}

function renderPaywallAction(account: AccountState, busy: boolean): string {
  if (account.status === 'loading') {
    return `<button type="button" class="btn btn-primary btn-unlock" disabled data-testid="buy-infinite">
      Checking your account…
    </button>`;
  }
  if (account.status === 'offline') {
    return `<button type="button" class="btn btn-primary btn-unlock" data-testid="retry-account" data-action="retry-account">
      Can't reach the server · Retry
    </button>`;
  }
  if (!account.user) {
    return `<button type="button" class="btn btn-primary btn-unlock" data-testid="signin-to-buy" data-action="open-account" data-next="infinite">
      Sign in to unlock · ${escapeHtml(INFINITE_PRICE_LABEL)}
    </button>
    <p class="paywall-note">Already bought it? Sign in and Infinite unlocks automatically.</p>`;
  }
  return `<button type="button" class="btn btn-primary btn-unlock" data-testid="buy-infinite" data-action="buy-infinite"${busy ? ' disabled' : ''}>
      ${busy ? 'Opening secure checkout…' : `Unlock Infinite Mode · ${escapeHtml(INFINITE_PRICE_LABEL)}`}
    </button>
    <p class="paywall-note">Secure checkout by Stripe · tied to ${escapeHtml(account.user.email)}</p>`;
}

export function renderInfinitePaywallScreen(opts: PaywallRenderOpts): string {
  const { muted, account, busy, error } = opts;

  return `<div class="shell shell-paywall">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip">ALL-ACCESS PASS</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    ${renderModeBar('infinite', false)}

    <main class="main-stage">
      <section class="dispatch-slip slip-paywall slip-enter" data-testid="infinite-paywall" aria-label="Unlock Infinite Mode">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-vi-band">
          <span class="slip-vi-title">LEONILLION · INFINITE ∞</span>
          <span class="paywall-price-pill">${escapeHtml(INFINITE_PRICE_LABEL)} ONE-TIME</span>
        </div>

        <h1 class="prompt-heading paywall-heading">Never wait for midnight.</h1>
        <p class="prompt-scope">
          One-time ${escapeHtml(INFINITE_PRICE_LABEL)} unlock — keep forever across GTA VI and the entire GTA series. No subscription, no ads.
        </p>

        <ul class="paywall-perks">
          <li>
            <span class="perk-icon" aria-hidden="true">∞</span>
            <div>
              <strong>Endless Sets of 5</strong>
              <span>Deal set after set, played just like the daily, from ${ALL_CATEGORIES.length + INFINITE_ONLY_CATEGORIES.length}+ categories (${countAnswers([...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES])}+ answers), including ${INFINITE_ONLY_CATEGORIES.length} you'll never see in the free daily.</span>
            </div>
          </li>
          <li>
            <span class="perk-icon" aria-hidden="true">★</span>
            <div>
              <strong>GTA VI Only or the Whole Series</strong>
              <span>Stick to Leonida or mix in every GTA game. No category repeats until you've played the whole pool.</span>
            </div>
          </li>
          <li>
            <span class="perk-icon" aria-hidden="true">⚡</span>
            <div>
              <strong>New Categories Every Day</strong>
              <span>Fresh, fact-checked categories land daily, so the pool keeps growing.</span>
            </div>
          </li>
          <li>
            <span class="perk-icon" aria-hidden="true">🔑</span>
            <div>
              <strong>Saved to Your Account</strong>
              <span>Sign in on any phone or computer and Infinite is already unlocked, with your stats synced.</span>
            </div>
          </li>
        </ul>

        ${renderPaywallAction(account, busy)}
        ${error ? `<p class="feedback-line is-error" data-testid="paywall-error" role="alert">${escapeHtml(error)}</p>` : ''}
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
