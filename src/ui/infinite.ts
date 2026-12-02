import type { InfiniteBestStats, InfiniteFilter, InfiniteRunState } from '../types.ts';
import { getCategoryById, getInfiniteRemainingMs } from '../game/infinite.ts';
import { ROUND_MS } from '../game/run.ts';
import { TIER_LABEL } from '../game/scoring.ts';
import { HEAT_ZONES, getHeatZoneIndex } from './heatRun.ts';
import { formatTimerDisplay } from './round.ts';
import {
  escapeHtml,
  renderEraBadge,
  renderFooter,
  renderLiveScore,
  renderModeBar,
  renderMuteButton,
  renderTierBadge,
  renderWordmark,
} from './shared.ts';

function renderInfiniteFilterToggle(active: InfiniteFilter): string {
  return `<div class="inf-filter-bar" role="group" aria-label="Infinite category pool">
    <button
      type="button"
      class="inf-filter-btn${active === 'gta6' ? ' is-active' : ''}"
      data-testid="inf-filter-gta6"
      data-action="set-inf-filter"
      data-filter="gta6"
      aria-pressed="${active === 'gta6'}"
    >
      GTA VI Only (Leonida)
    </button>
    <button
      type="button"
      class="inf-filter-btn${active === 'all' ? ' is-active' : ''}"
      data-testid="inf-filter-all"
      data-action="set-inf-filter"
      data-filter="all"
      aria-pressed="${active === 'all'}"
    >
      All GTA Series
    </button>
  </div>`;
}

export function renderInfiniteReadyScreen(opts: {
  run: InfiniteRunState;
  best: InfiniteBestStats;
  muted: boolean;
  unlockNotice?: string;
}): string {
  const { run, best, muted, unlockNotice = '' } = opts;
  const cat = getCategoryById(run.categoryId);

  return `<div class="shell shell-intro">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">INFINITE MODE ∞</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    ${renderModeBar('infinite', true)}
    ${unlockNotice ? `<div class="daily-toast" role="status">${escapeHtml(unlockNotice)}</div>` : ''}

    <div class="stats-bar" data-testid="inf-best-bar">
      <span>BEST PTS <strong>${best.bestPoints}</strong></span>
      <span aria-hidden="true">·</span>
      <span>BEST STREAK <strong>${best.bestStreak}</strong></span>
      <span aria-hidden="true">·</span>
      <span>RUNS <strong>${best.runsPlayed}</strong></span>
    </div>

    ${renderInfiniteFilterToggle(run.filter)}

    <main class="main-stage">
      <section class="dispatch-slip slip-intro slip-enter" aria-label="Infinite mode opener">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">PROMPT #01 · ∞</span>
          <div class="meta-right">
            ${renderEraBadge(cat.era)}
            <span class="mono-kicker">${escapeHtml(cat.label)}</span>
          </div>
        </div>
        <h1 class="prompt-heading" data-testid="prompt">${escapeHtml(cat.prompt)}</h1>
        <p class="prompt-scope">${escapeHtml(cat.scope)}</p>
        <div class="slip-divider" aria-hidden="true"></div>
        <div class="intro-stars-wrap">
          <p class="scoring-line" data-testid="scoring-line">Keep scoring to hold your streak. Repeat answers lock out.</p>
        </div>
        <button type="button" class="btn btn-primary btn-start" data-testid="start" data-action="start">
          Start Infinite Run · 20s
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}

export function renderInfiniteRoundScreen(opts: {
  run: InfiniteRunState;
  muted: boolean;
  resumedOnLoad: boolean;
  feedback?: string;
}): string {
  const { run, muted, resumedOnLoad, feedback = '' } = opts;
  const cat = getCategoryById(run.categoryId);
  const remainingMs = getInfiniteRemainingMs(run);
  const ratio = Math.max(0, Math.min(1, remainingMs / ROUND_MS));
  const timer = formatTimerDisplay(remainingMs);
  const usedCount = (run.usedAnswerIds[cat.id] ?? []).length;

  return `<div class="shell shell-round">
    <header class="top-bar top-bar-compact">
      <div class="round-progress">
        <span class="round-pill">∞ #${run.roundNumber}</span>
        <span class="inf-streak-pill" data-testid="inf-streak">🔥 ${run.currentStreak} · ★ ${run.totalStars}</span>
      </div>
      <div class="top-bar-right">
        ${renderLiveScore(run.totalPoints)}
        ${renderMuteButton(muted)}
      </div>
    </header>

    <main class="main-stage main-stage-round">
      <div class="timer-panel ${timer.urgent ? 'is-urgent' : ''}" data-timer-panel>
        <div class="fm-eq" data-fm-eq aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="timer-track" aria-hidden="true">
          <div class="timer-fill" data-timer-fill style="transform: scaleX(${ratio.toFixed(4)})"></div>
        </div>
        <span
          class="timer-readout"
          data-testid="timer"
          data-remaining-ms="${Math.round(remainingMs)}"
          aria-live="off"
        >${escapeHtml(timer.text)}</span>
      </div>

      <section class="dispatch-slip slip-round slip-enter${cat.era === 'gta6' ? ' is-gta6-round' : ''}" aria-label="Infinite round ${run.roundNumber}">
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">INFINITE #${String(run.roundNumber).padStart(2, '0')}</span>
          <div class="meta-right">
            ${renderEraBadge(cat.era)}
            <span class="mono-kicker">${escapeHtml(cat.label)}${usedCount > 0 ? ` (${usedCount} used)` : ''}</span>
          </div>
        </div>
        <h1 class="prompt-heading prompt-heading-round" data-testid="prompt">${escapeHtml(cat.prompt)}</h1>
        <p class="prompt-scope">${escapeHtml(cat.scope)}</p>

        <form class="guess-form" data-form="guess" novalidate>
          <div class="guess-row">
            <input
              type="text"
              class="guess-input"
              data-testid="guess-input"
              name="guess"
              value="${escapeHtml(run.lastGuess)}"
              placeholder="${resumedOnLoad ? 'Tap to type' : 'Type an answer…'}"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              enterkeyhint="go"
              aria-label="Your answer for infinite round ${run.roundNumber}"
              aria-invalid="${feedback ? 'true' : 'false'}"
            />
            <button type="submit" class="btn btn-primary btn-submit" data-testid="submit">
              Lock
            </button>
          </div>
          <div class="guess-meta-row">
            <p class="feedback-line${feedback ? ' is-error' : ''}" data-testid="feedback" aria-live="polite">${escapeHtml(feedback)}</p>
            <button type="button" class="btn-skip" data-testid="skip" data-action="skip">
              End run
            </button>
          </div>
        </form>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}

export function renderInfiniteRevealScreen(opts: {
  run: InfiniteRunState;
  muted: boolean;
}): string {
  const { run, muted } = opts;
  const cat = getCategoryById(run.categoryId);
  const last = run.lastRound;
  const answer = last?.answerId ? cat.answers.find((a) => a.id === last.answerId) : null;
  const earnedStarNow = last?.star === 1;
  const zone = answer ? HEAT_ZONES[getHeatZoneIndex(answer.tier)] : HEAT_ZONES[0];

  const stampHtml = earnedStarNow
    ? `<div class="wanted-stamp" data-testid="star-stamp" aria-label="Wanted star earned">WANTED ★</div>`
    : '';

  return `<div class="shell shell-reveal">
    <header class="top-bar top-bar-compact">
      <div class="round-progress">
        <span class="round-pill">∞ #${run.roundNumber}</span>
        <span class="inf-streak-pill" data-testid="inf-streak">🔥 ${run.currentStreak} · ★ ${run.totalStars}</span>
      </div>
      <div class="top-bar-right">
        ${renderLiveScore(run.totalPoints)}
        ${renderMuteButton(muted)}
      </div>
    </header>

    <main class="main-stage">
      <section class="dispatch-slip slip-reveal slip-enter${earnedStarNow ? ' has-star-glow' : ''}" data-testid="reveal" aria-label="Infinite round result">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">INFINITE #${String(run.roundNumber).padStart(2, '0')}</span>
          <div class="meta-right">
            ${renderEraBadge(cat.era)}
            <span class="mono-kicker">${escapeHtml(cat.label)}</span>
          </div>
        </div>

        ${
          answer && last
            ? `<div class="reveal-hero ${earnedStarNow ? 'is-star-hit' : ''}">
                ${stampHtml}
                <div class="reveal-badge-row">
                  <span data-testid="reveal-tier">${renderTierBadge(answer.tier)}</span>
                  <span class="reveal-points" data-testid="reveal-points" data-target-pts="${last.points}">+${last.points}</span>
                </div>
                <p class="reveal-zone-line">${escapeHtml(zone.code)} · ${escapeHtml(zone.region)}</p>
                <h1 class="reveal-answer-name" data-testid="reveal-name">${escapeHtml(answer.name)}</h1>
                <p class="reveal-fact">${escapeHtml(answer.reveal)}</p>
              </div>`
            : ''
        }

        <div class="slip-divider" aria-hidden="true"></div>
        <p class="sheet-stats">Streak: ${run.currentStreak} cleared · Run total: ${run.totalPoints} pts · ${run.totalStars} ★</p>

        <button type="button" class="btn btn-primary btn-next" data-testid="next" data-action="next">
          Next Prompt · 20s
        </button>
        <button
          type="button"
          class="btn-text-link"
          data-testid="infinite-cashout"
          data-action="infinite-cashout"
        >
          Cash out &amp; save run
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}

export function renderInfiniteOverScreen(opts: {
  run: InfiniteRunState;
  best: InfiniteBestStats;
  muted: boolean;
  shareStatus: string;
}): string {
  const { run, best, muted, shareStatus } = opts;
  const cat = getCategoryById(run.categoryId);
  const missAns = cat.answers.find((a) => a.id === cat.missRevealId) ?? cat.answers[0];
  const filterLabel = run.filter === 'gta6' ? 'GTA VI Only' : 'All GTA Series';
  const headline = run.endReason === 'cashout' ? 'Run Cashed Out' : 'Streak Broken';

  const missedBoxHtml =
    run.endReason === 'miss'
      ? `<div class="got-away-box inf-missed-box">
          <span class="got-away-kicker">Ended on ${escapeHtml(cat.label)} — one valid cut:</span>
          <div class="got-away-head">
            <strong class="inf-missed-name">${escapeHtml(missAns.name)}</strong>
            <span class="got-away-tier">${escapeHtml(TIER_LABEL[missAns.tier])}</span>
          </div>
          <p class="reveal-fact">${escapeHtml(missAns.reveal)}</p>
        </div>`
      : '';

  return `<div class="shell shell-slip">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip">INFINITE SUMMARY</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    ${renderModeBar('infinite', true)}
    ${renderInfiniteFilterToggle(run.filter)}

    <main class="main-stage">
      <section class="dispatch-slip slip-final slip-enter" data-testid="infinite-slip" aria-label="Infinite run summary">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-vi-band">
          <span class="slip-vi-title">INFINITE · ${escapeHtml(headline.toUpperCase())}</span>
          <span class="slip-vi-edition">${escapeHtml(filterLabel)}</span>
        </div>

        <div class="slip-total-block">
          <div class="slip-total-value" data-testid="infinite-total" data-target-total="${run.totalPoints}">${run.totalPoints} PTS</div>
          <div class="inf-summary-pills">
            <span class="inf-stat-chip">STREAK <strong>${run.peakStreak}</strong></span>
            <span class="inf-stat-chip">CLEARED <strong>${run.roundsCleared}</strong></span>
            <span class="inf-stat-chip">WANTED <strong>★ ${run.totalStars}</strong></span>
          </div>
        </div>

        ${missedBoxHtml}

        <div class="inf-records-line">
          ALL-TIME BEST: <strong>${best.bestPoints} PTS</strong> · STREAK <strong>${best.bestStreak}</strong> · ★ <strong>${best.bestStars}</strong>
        </div>

        <div class="slip-actions">
          <button
            type="button"
            class="btn btn-primary"
            data-testid="infinite-restart"
            data-action="infinite-restart"
          >
            Run Again · 20s
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            data-testid="copy-link"
            data-action="infinite-share"
          >
            Copy Score
          </button>
        </div>

        ${shareStatus ? `<p class="share-status-note" role="status">${escapeHtml(shareStatus)}</p>` : ''}
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
