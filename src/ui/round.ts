import type { Edition, RunState } from '../types.ts';
import { getRemainingMs, ROUND_MS } from '../game/run.ts';
import { MAX_POINTS } from '../game/scoring.ts';
import {
  escapeHtml,
  renderEraBadge,
  renderFooter,
  renderLiveScore,
  renderMuteButton,
  renderStarRow,
} from './shared.ts';

export interface RoundRenderOpts {
  edition: Edition;
  run: RunState;
  muted: boolean;
  resumedOnLoad: boolean;
  feedback?: string;
  challengeTarget?: { total: number; stars: number } | null;
}

export function formatTimerDisplay(remainingMs: number): { text: string; urgent: boolean } {
  const sec = Math.ceil(Math.max(0, remainingMs) / 1000);
  const urgent = remainingMs <= 5000;
  return {
    text: urgent ? `${sec}…` : `${sec}s`,
    urgent,
  };
}

export function renderRoundScreen(opts: RoundRenderOpts): string {
  const { edition, run, muted, resumedOnLoad, feedback = '', challengeTarget } = opts;
  const cat = edition.categories[run.roundIndex];
  const starsEarned = run.rounds.reduce((sum, r) => sum + r.star, 0);
  const currentScore = run.rounds.reduce((sum, r) => sum + r.points, 0);
  const remainingMs = getRemainingMs(run);
  const ratio = Math.max(0, Math.min(1, remainingMs / ROUND_MS));
  const timer = formatTimerDisplay(remainingMs);
  const roundNum = run.roundIndex + 1;
  const totalRounds = edition.categories.length;

  const challengeBanner = challengeTarget
    ? `<div class="challenge-ribbon" role="status">
        <span>CHALLENGE TARGET: <strong>${challengeTarget.total}/${MAX_POINTS}</strong></span>
        <span class="ribbon-sealed">Their answers stay sealed</span>
      </div>`
    : '';

  const placeholder = resumedOnLoad ? 'Tap to type' : 'Type an answer…';

  return `<div class="shell shell-round">
    <header class="top-bar top-bar-compact">
      <div class="round-progress">
        <span class="round-pill">${roundNum}/${totalRounds}</span>
        ${renderStarRow(starsEarned, { testId: 'header-stars', size: 'sm' })}
      </div>
      <div class="top-bar-right">
        ${renderLiveScore(currentScore)}
        ${renderMuteButton(muted)}
      </div>
    </header>

    ${challengeBanner}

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

      <section class="dispatch-slip slip-round slip-enter${cat.era === 'gta6' ? ' is-gta6-round' : ''}" aria-label="Round ${roundNum} prompt">
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">DISPATCH 0${roundNum}/0${totalRounds}</span>
          <div class="meta-right">
            ${edition.replays?.includes(cat.id) ? '<span class="replay-tag" data-testid="replay-tag" title="Ran in an earlier dispatch">REPEAT</span>' : ''}
            ${renderEraBadge(cat.era)}
            <span class="mono-kicker">${escapeHtml(cat.label)}</span>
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
              placeholder="${placeholder}"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              enterkeyhint="go"
              aria-label="Your answer for round ${roundNum}"
              aria-invalid="${feedback ? 'true' : 'false'}"
            />
            <button type="submit" class="btn btn-primary btn-submit" data-testid="submit">
              Lock
            </button>
          </div>
          <div class="guess-meta-row">
            <p class="feedback-line${feedback ? ' is-error' : ''}" data-testid="feedback" aria-live="polite">${escapeHtml(feedback)}</p>
            <button type="button" class="btn-skip" data-testid="skip" data-action="skip">
              Skip
            </button>
          </div>
        </form>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
