import type { Edition, RunState } from '../types.ts';
import { TIER_LABEL } from '../game/scoring.ts';
import { HEAT_ZONES, getHeatZoneIndex } from './heatRun.ts';
import {
  escapeHtml,
  renderEraBadge,
  renderFooter,
  renderLiveScore,
  renderMuteButton,
  renderStarRow,
  renderTierBadge,
} from './shared.ts';

export interface RevealRenderOpts {
  edition: Edition;
  run: RunState;
  muted: boolean;
  inChallenge: boolean;
  /** e.g. "Found by 3% of players" (null hides the line). */
  rarity?: string | null;
}

export function renderRevealScreen(opts: RevealRenderOpts): string {
  const { edition, run, muted, inChallenge } = opts;
  const rarityHtml = `<p class="reveal-rarity" data-testid="reveal-rarity"${opts.rarity ? '' : ' hidden'}>${escapeHtml(opts.rarity ?? '')}</p>`;
  const cat = edition.categories[run.roundIndex];
  const result = run.rounds[run.roundIndex];
  const starsEarned = run.rounds.reduce((sum, r) => sum + r.star, 0);
  const currentScore = run.rounds.reduce((sum, r) => sum + r.points, 0);
  const earnedStarNow = result?.star === 1;
  const popIndex = earnedStarNow ? starsEarned - 1 : -1;

  const deepCuts = cat.answers.filter((a) => a.tier === 'deep-cut').length;
  const legendaries = cat.answers.filter((a) => a.tier === 'legendary').length;
  const sheetSummary = `Sheet had ${cat.answers.length} valid · ${deepCuts} Deep Cut${deepCuts === 1 ? '' : 's'} · ${legendaries} Legendary`;

  const isLast = run.roundIndex >= edition.categories.length - 1;
  const nextCat = isLast ? null : edition.categories[run.roundIndex + 1];
  const nextLabel = isLast
    ? inChallenge
      ? 'Open the showdown'
      : 'See dispatch slip'
    : 'Next · 20s';
  const teaser = nextCat
    ? `Up next${nextCat.era === 'gta6' ? ' (GTA VI)' : ''}: ${nextCat.label}`
    : inChallenge
      ? 'All five locked — ready to unseal the showdown'
      : 'All five locked — ready for your dispatch slip';

  let bodyHtml = '';

  if (result && result.outcome === 'correct' && result.answerId) {
    const answer = cat.answers.find((a) => a.id === result.answerId)!;
    const zone = HEAT_ZONES[getHeatZoneIndex(answer.tier)];
    const stampHtml = earnedStarNow
      ? `<div class="wanted-stamp" data-testid="star-stamp" aria-label="Wanted star earned">WANTED ★</div>`
      : '';

    bodyHtml = `
      <div class="reveal-hero ${earnedStarNow ? 'is-star-hit' : ''}">
        ${stampHtml}
        <div class="reveal-badge-row">
          <span data-testid="reveal-tier">${renderTierBadge(answer.tier)}</span>
          <span class="reveal-points" data-testid="reveal-points" data-target-pts="${result.points}">+${result.points}</span>
        </div>
        <p class="reveal-zone-line">${escapeHtml(zone.code)} · ${escapeHtml(zone.region)}</p>
        <h1 class="reveal-answer-name" data-testid="reveal-name">${escapeHtml(answer.name)}</h1>
        ${rarityHtml}
        <p class="reveal-fact">${escapeHtml(answer.reveal)}</p>
      </div>
    `;
  } else {
    const missAnswer = cat.answers.find((a) => a.id === cat.missRevealId) ?? cat.answers[0];
    const heading = result?.outcome === 'skip' ? 'Skipped' : "Time's up";
    const statusBadge = result?.outcome === 'skip' ? 'SKIPPED' : 'TIMEOUT';

    bodyHtml = `
      <div class="reveal-hero is-miss">
        <div class="reveal-badge-row">
          <span class="tier-badge tier-miss" data-testid="reveal-tier">${statusBadge}</span>
          <span class="reveal-points is-zero" data-testid="reveal-points">0 pts</span>
        </div>
        <p class="miss-headline">${escapeHtml(heading)}</p>
        ${rarityHtml}
        <div class="got-away-box">
          <span class="got-away-kicker">One that got away:</span>
          <div class="got-away-head">
            <h1 class="reveal-answer-name reveal-answer-miss" data-testid="reveal-name">${escapeHtml(missAnswer.name)}</h1>
            <span class="got-away-tier">${escapeHtml(TIER_LABEL[missAnswer.tier])}</span>
          </div>
          <p class="reveal-fact">${escapeHtml(missAnswer.reveal)}</p>
        </div>
      </div>
    `;
  }

  return `<div class="shell shell-reveal">
    <header class="top-bar top-bar-compact">
      <div class="round-progress">
        <span class="round-pill">${run.roundIndex + 1}/${edition.categories.length}</span>
        ${renderStarRow(starsEarned, { testId: 'header-stars', size: 'sm', popIndex })}
      </div>
      <div class="top-bar-right">
        ${renderLiveScore(currentScore)}
        ${renderMuteButton(muted)}
      </div>
    </header>

    <main class="main-stage">
      <section class="dispatch-slip slip-reveal slip-enter${earnedStarNow ? ' has-star-glow' : ''}" data-testid="reveal" aria-label="Round result">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">DISPATCH 0${run.roundIndex + 1}/0${edition.categories.length}</span>
          <div class="meta-right">
            ${renderEraBadge(cat.era)}
            <span class="mono-kicker">${escapeHtml(cat.label)}</span>
          </div>
        </div>

        ${bodyHtml}

        <div class="slip-divider" aria-hidden="true"></div>
        <p class="sheet-stats">${escapeHtml(sheetSummary)}</p>
        <p class="next-teaser">${escapeHtml(teaser)}</p>

        <button type="button" class="btn btn-primary btn-next" data-testid="next" data-action="next">
          ${escapeHtml(nextLabel)}
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
