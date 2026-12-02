import type { AppMode, Edition, PlayerStats, RunState } from '../types.ts';
import { INFINITE_PRICE_LABEL } from '../config/monetization.ts';
import { MAX_POINTS, scoreSheet, TIER_LABEL } from '../game/scoring.ts';
import { formatCountdownToMidnight } from './animate.ts';
import {
  escapeHtml,
  formatEditionNumber,
  renderAllAnswersDrawer,
  renderFooter,
  renderModeBar,
  renderMuteButton,
  renderStarRow,
  renderStatsBar,
  renderWordmark,
} from './shared.ts';

export interface SlipRenderOpts {
  edition: Edition;
  activeMode: AppMode;
  infiniteUnlocked: boolean;
  run: RunState;
  stats: PlayerStats;
  muted: boolean;
  shareUrl: string | null;
  shareStatus: string;
}

export function renderSlipScreen(opts: SlipRenderOpts): string {
  const { edition, activeMode, infiniteUnlocked, run, stats, muted, shareUrl, shareStatus } = opts;
  const answerIds = edition.categories.map((_, i) => run.rounds[i]?.answerId ?? null);
  const scored = scoreSheet(edition, answerIds);

  const rowsHtml = scored.rows
    .map((row, idx) => {
      const cat = edition.categories[idx];
      const round = run.rounds[idx];
      const answerDisplay = row.answer ? escapeHtml(row.answer.name) : '—';
      const subText = row.tier
        ? `${TIER_LABEL[row.tier]}${row.star ? ' ★' : ''}`
        : round?.outcome === 'skip'
          ? 'Skipped'
          : "Time's up";

      return `<li class="slip-row slip-row-cascade ${row.star ? 'is-star-row' : ''}" style="--row-i:${idx}">
        <span class="slip-row-num">0${idx + 1}</span>
        <div class="slip-row-main">
          <span class="slip-row-cat">${escapeHtml(row.categoryLabel)}${cat.era === 'gta6' ? ' · GTA VI' : ''}</span>
          <span class="slip-row-ans">${answerDisplay}</span>
        </div>
        <div class="slip-row-score">
          <span class="slip-row-tier tier-text-${row.tier ?? 'miss'}">${escapeHtml(subText)}</span>
          <span class="slip-row-pts">${row.points > 0 ? `+${row.points}` : '0'}</span>
        </div>
      </li>`;
    })
    .join('');

  const shareBoxHtml = shareUrl
    ? `<div class="share-url-box">
        <label class="share-url-label" for="share-url-input">${escapeHtml(shareStatus || 'Challenge link ready')}</label>
        <input
          id="share-url-input"
          type="text"
          readonly
          class="share-url-input"
          data-testid="share-url"
          value="${escapeHtml(shareUrl)}"
          aria-label="Challenge link"
        />
      </div>`
    : shareStatus
      ? `<p class="share-status-note" role="status">${escapeHtml(shareStatus)}</p>`
      : '';

  const infCtaText = infiniteUnlocked
    ? 'Keep running · Play Infinite Mode ∞'
    : `Want endless rounds? Unlock Infinite Mode (GTA VI & All GTA) · ${INFINITE_PRICE_LABEL}`;

  return `<div class="shell shell-slip">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">${escapeHtml(edition.title.toUpperCase())} · ${escapeHtml(formatEditionNumber(edition.number))}</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    ${renderModeBar(activeMode, infiniteUnlocked)}
    ${renderStatsBar(stats)}

    <main class="main-stage">
      <section class="dispatch-slip slip-final slip-enter" data-testid="slip" aria-label="Final dispatch slip">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-vi-band">
          <span class="slip-vi-title">LEONILLION · DISPATCH SLIP</span>
          <span class="slip-vi-edition">${escapeHtml(edition.title)}</span>
        </div>

        <div class="slip-total-block">
          <div class="slip-total-value" data-testid="slip-total" data-target-total="${scored.total}">${scored.total}/${MAX_POINTS}</div>
          ${renderStarRow(scored.stars, { testId: 'slip-stars', size: 'lg', staggerPop: true })}
        </div>

        <ol class="slip-list">${rowsHtml}</ol>

        <div class="slip-barcode" aria-hidden="true"></div>
        <p class="slip-serial">EDITION ${escapeHtml(edition.id.toUpperCase())} · SAVED TO BROWSER</p>
        <p class="next-dispatch-line">
          NEXT DISPATCH IN <strong data-testid="next-dispatch-timer">${formatCountdownToMidnight()}</strong>
        </p>

        <div class="slip-actions">
          <button type="button" class="btn btn-primary" data-testid="challenge" data-action="challenge">
            Challenge a friend
          </button>
          <button type="button" class="btn btn-secondary" data-testid="copy-link" data-action="copy-link">
            Copy link
          </button>
        </div>

        ${shareBoxHtml}
      </section>

      <button
        type="button"
        class="inf-upsell-banner"
        data-action="select-mode"
        data-mode="infinite"
      >
        <span>${escapeHtml(infCtaText)}</span>
        <span aria-hidden="true">→</span>
      </button>

      ${renderAllAnswersDrawer(edition)}
    </main>

    ${renderFooter()}
  </div>`;
}
