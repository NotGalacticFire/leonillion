import type { AppMode, CategoryEra, Edition, PlayerStats, Tier } from '../types.ts';
import { INFINITE_PRICE_LABEL } from '../config/monetization.ts';
import { MAX_STARS, TIER_LABEL, TIER_POINTS } from '../game/scoring.ts';
import { getAccount } from '../account/client.ts';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderStarSvg(filled: boolean, pop = false, delayMs = 0): string {
  const cls = `wanted-star ${filled ? 'is-filled' : 'is-empty'}${pop ? ' is-pop' : ''}`;
  const styleAttr = pop && delayMs > 0 ? ` style="animation-delay:${delayMs}ms"` : '';
  return `<svg class="${cls}"${styleAttr} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 2.4l2.75 5.88 6.48.82-4.76 4.46 1.24 6.44L12 16.86 6.29 20l1.24-6.44L2.77 9.1l6.48-.82L12 2.4z"/>
  </svg>`;
}

export function renderStarRow(
  count: number,
  opts: { testId?: string; size?: 'sm' | 'md' | 'lg'; popIndex?: number; staggerPop?: boolean } = {}
): string {
  const clamped = Math.max(0, Math.min(MAX_STARS, count));
  const sizeClass = opts.size ? `stars-${opts.size}` : 'stars-md';
  const testIdAttr = opts.testId ? ` data-testid="${opts.testId}"` : '';
  const stars = Array.from({ length: MAX_STARS }, (_, i) => {
    const filled = i < clamped;
    const pop = opts.staggerPop ? filled : opts.popIndex === i;
    const delayMs = opts.staggerPop && filled ? i * 100 : 0;
    return renderStarSvg(filled, pop, delayMs);
  }).join('');
  return `<div class="star-row ${sizeClass}"${testIdAttr} data-count="${clamped}" role="img" aria-label="Wanted level ${clamped} of ${MAX_STARS}">${stars}</div>`;
}

export function renderLiveScore(points: number): string {
  return `<span class="live-score-pill" aria-label="Score ${points}"><span class="live-score-lbl">PTS</span><span class="live-score-val" data-testid="live-score">${points}</span></span>`;
}

export function renderEraBadge(era: CategoryEra): string {
  if (era === 'gta6') {
    return `<span class="era-badge era-gta6" data-testid="era-badge">GTA VI · LEONIDA</span>`;
  }
  return `<span class="era-badge era-series" data-testid="era-badge">ALL GTA</span>`;
}

export function renderModeBar(activeMode: AppMode, infiniteUnlocked: boolean): string {
  const infTag = infiniteUnlocked
    ? `<span class="mode-tag is-unlocked">VIP</span>`
    : `<span class="mode-tag is-locked">${escapeHtml(INFINITE_PRICE_LABEL)}</span>`;

  return `<nav class="mode-bar" aria-label="Game modes">
    <button
      type="button"
      class="mode-tab${activeMode === 'all' ? ' is-active' : ''}"
      data-testid="mode-all-gta"
      data-action="select-mode"
      data-mode="all"
      aria-pressed="${activeMode === 'all'}"
    >
      All GTA
    </button>
    <button
      type="button"
      class="mode-tab mode-tab-vi${activeMode === 'gta6' ? ' is-active' : ''}"
      data-testid="mode-gta6"
      data-action="select-mode"
      data-mode="gta6"
      aria-pressed="${activeMode === 'gta6'}"
    >
      GTA VI Only
    </button>
    <button
      type="button"
      class="mode-tab mode-tab-inf${activeMode === 'infinite' ? ' is-active' : ''}"
      data-testid="mode-infinite"
      data-action="select-mode"
      data-mode="infinite"
      aria-pressed="${activeMode === 'infinite'}"
    >
      <span>Infinite ∞</span>
      ${infTag}
    </button>
  </nav>
  ${renderAccountStrip()}`;
}

/** One-line account status under the mode bar: sign-in prompt or who is signed in. */
export function renderAccountStrip(): string {
  const account = getAccount();
  if (account.status === 'loading') {
    return `<div class="account-strip is-loading" data-testid="account-strip" aria-hidden="true">&nbsp;</div>`;
  }
  if (account.status === 'offline') {
    return `<div class="account-strip" data-testid="account-strip">
      <span class="account-strip-text">Offline · stats save on this device</span>
    </div>`;
  }
  if (!account.user) {
    return `<div class="account-strip" data-testid="account-strip">
      <span class="account-strip-text">Save stats &amp; purchases across devices</span>
      <button type="button" class="account-strip-btn" data-testid="open-account" data-action="open-account">Sign in</button>
    </div>`;
  }
  return `<div class="account-strip is-signed-in" data-testid="account-strip">
    <span class="account-strip-text"><span class="account-dot" aria-hidden="true"></span><span class="account-email" data-testid="account-email">${escapeHtml(account.user.email)}</span> · synced</span>
    <button type="button" class="account-strip-btn" data-testid="open-account" data-action="open-account">Account</button>
  </div>`;
}

export function renderMuteButton(muted: boolean): string {
  const label = muted ? 'Sound off' : 'Sound on';
  const icon = muted
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`
    : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  return `<button type="button" class="mute-btn" data-action="toggle-mute" aria-pressed="${muted}" aria-label="${label}" title="${label}">
    ${icon}
    <span class="mute-text">${muted ? 'Muted' : 'Sound'}</span>
  </button>`;
}

export function renderWordmark(): string {
  return `<span class="wordmark" aria-label="Leonillion"><span class="wordmark-leon">LEON</span>ILLION</span>`;
}

export function renderTierBadge(tier: Tier, extraText = ''): string {
  const starMark = tier === 'deep-cut' || tier === 'legendary' ? ' ★' : '';
  const label = `${TIER_LABEL[tier]}${starMark}${extraText}`;
  return `<span class="tier-badge tier-${tier}">${escapeHtml(label)}</span>`;
}

export function renderStatsBar(stats: PlayerStats): string {
  if (stats.played <= 0) return '';
  return `<div class="stats-bar" data-testid="stats-bar" aria-label="Saved career stats">
    <span>STREAK <strong>${stats.streak}d</strong></span>
    <span aria-hidden="true">·</span>
    <span>PLAYED <strong>${stats.played}</strong></span>
    <span aria-hidden="true">·</span>
    <span>BEST <strong>${stats.bestScore}</strong></span>
    <span aria-hidden="true">·</span>
    <span>★ <strong>${stats.totalStars}</strong></span>
  </div>`;
}

export function renderFooter(): string {
  return `<footer class="site-footer">
    <p>Leonillion · Unofficial fan game. Not affiliated with Rockstar Games or Take-Two Interactive.</p>
  </footer>`;
}

export function renderAllAnswersDrawer(edition: Edition): string {
  const tierOrder: Tier[] = ['legendary', 'deep-cut', 'fan-pick', 'familiar'];
  const sections = edition.categories
    .map((cat, idx) => {
      const sorted = [...cat.answers].sort(
        (a, b) => tierOrder.indexOf(a.tier) - tierOrder.indexOf(b.tier)
      );
      const items = sorted
        .map(
          (ans) => `<li class="answer-sheet-row">
            <span class="answer-sheet-name">${escapeHtml(ans.name)}</span>
            <span class="answer-sheet-meta">
              ${renderTierBadge(ans.tier)}
              <span class="mono-pts">+${TIER_POINTS[ans.tier]}</span>
            </span>
          </li>`
        )
        .join('');
      const sources = cat.sources
        .map((url) => {
          let host = url;
          try {
            host = new URL(url).hostname.replace(/^www\./, '');
          } catch {
            // keep raw
          }
          return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(host)}</a>`;
        })
        .join(' · ');

      return `<div class="drawer-cat">
        <div class="drawer-cat-head">
          <span class="mono-tag">0${idx + 1}</span>
          <strong>${escapeHtml(cat.label)}</strong>
          ${cat.era === 'gta6' ? '<span class="drawer-vi-tag">GTA VI</span>' : ''}
          <span class="drawer-count">${cat.answers.length} valid</span>
        </div>
        <p class="drawer-prompt">${escapeHtml(cat.prompt)}</p>
        <ul class="answer-sheet-list">${items}</ul>
        <p class="drawer-sources">Sources: ${sources}</p>
      </div>`;
    })
    .join('');

  return `<details class="answers-drawer">
    <summary class="answers-drawer-toggle">See every valid answer &amp; sources</summary>
    <div class="answers-drawer-body">${sections}</div>
  </details>`;
}

export function formatEditionNumber(num: number): string {
  return `No. ${String(num).padStart(3, '0')}`;
}
