import type { AppMode, Edition, PlayerStats } from '../types.ts';
import {
  escapeHtml,
  formatEditionNumber,
  renderEraBadge,
  renderFooter,
  renderModeBar,
  renderMuteButton,
  renderStarRow,
  renderStatsBar,
  renderWordmark,
} from './shared.ts';

export function renderIntroScreen(
  edition: Edition,
  activeMode: AppMode,
  infiniteUnlocked: boolean,
  muted: boolean,
  stats: PlayerStats,
  dailyNotice = ''
): string {
  const firstCat = edition.categories[0];
  const isViOnly = activeMode === 'gta6';
  const lineupHint = isViOnly
    ? '100% GTA VI · All five prompts set in Leonida'
    : 'All GTA games + 1 GTA VI spotlight · Auto-updates daily';
  const replays = edition.replays?.length ?? 0;
  const replayNote = replays
    ? `<p class="inf-reshuffle-note daily-replay-note" data-testid="daily-replays">Repeat notice: ${replays} of today's ${edition.categories.length} categories already ran in an earlier dispatch, because every verified category has been used. They're marked REPEAT. Unused categories always go first when there are any.</p>`
    : '';

  return `<div class="shell shell-intro">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">${escapeHtml(edition.title.toUpperCase())} · ${escapeHtml(formatEditionNumber(edition.number))}</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    ${renderModeBar(activeMode, infiniteUnlocked)}

    ${dailyNotice ? `<div class="daily-toast" role="status">${escapeHtml(dailyNotice)}</div>` : ''}
    ${renderStatsBar(stats)}

    <main class="main-stage">
      <section class="dispatch-slip slip-intro slip-enter${isViOnly ? ' is-gta6-round' : ''}" aria-label="First prompt preview">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">DISPATCH 01/05</span>
          <div class="meta-right">
            ${edition.replays?.includes(firstCat.id) ? '<span class="replay-tag" data-testid="replay-tag">REPEAT</span>' : ''}
            ${renderEraBadge(firstCat.era)}
            <span class="mono-kicker">${escapeHtml(firstCat.label)}</span>
          </div>
        </div>
        <h1 class="prompt-heading" data-testid="prompt">${escapeHtml(firstCat.prompt)}</h1>
        <p class="prompt-scope">${escapeHtml(firstCat.scope)}</p>
        ${replayNote}
        <div class="slip-divider" aria-hidden="true"></div>
        <div class="intro-stars-wrap">
          ${renderStarRow(0, { testId: 'header-stars', size: 'lg' })}
          <p class="scoring-line" data-testid="scoring-line">Rarer answers score more. Deep cuts earn a ★.</p>
          <p class="intro-vi-note">${escapeHtml(lineupHint)}</p>
        </div>
        <button type="button" class="btn btn-primary btn-start" data-testid="start" data-action="start">
          Start · 20s
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
