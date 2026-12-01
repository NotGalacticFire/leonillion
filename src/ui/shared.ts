import type { Edition, Tier } from '../types.ts';
import { MAX_STARS, TIER_LABEL, TIER_POINTS } from '../game/scoring.ts';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderStarSvg(filled: boolean, pop = false): string {
  const cls = `wanted-star ${filled ? 'is-filled' : 'is-empty'}${pop ? ' is-pop' : ''}`;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 2.4l2.75 5.88 6.48.82-4.76 4.46 1.24 6.44L12 16.86 6.29 20l1.24-6.44L2.77 9.1l6.48-.82L12 2.4z"/>
  </svg>`;
}

export function renderStarRow(
  count: number,
  opts: { testId?: string; size?: 'sm' | 'md' | 'lg'; popIndex?: number } = {}
): string {
  const clamped = Math.max(0, Math.min(MAX_STARS, count));
  const sizeClass = opts.size ? `stars-${opts.size}` : 'stars-md';
  const testIdAttr = opts.testId ? ` data-testid="${opts.testId}"` : '';
  const stars = Array.from({ length: MAX_STARS }, (_, i) =>
    renderStarSvg(i < clamped, opts.popIndex === i)
  ).join('');
  return `<div class="star-row ${sizeClass}"${testIdAttr} data-count="${clamped}" role="img" aria-label="Wanted level ${clamped} of ${MAX_STARS}">${stars}</div>`;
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
  return `<span class="wordmark" aria-label="GTA6llion">GTA<span class="wordmark-six">6</span>LLION</span>`;
}

export function renderTierBadge(tier: Tier, extraText = ''): string {
  const starMark = tier === 'deep-cut' || tier === 'legendary' ? ' ★' : '';
  const label = `${TIER_LABEL[tier]}${starMark}${extraText}`;
  return `<span class="tier-badge tier-${tier}">${escapeHtml(label)}</span>`;
}

export function renderFooter(): string {
  return `<footer class="site-footer">
    <p>Unofficial fan game. Not affiliated with Rockstar Games or Take-Two Interactive.</p>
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
