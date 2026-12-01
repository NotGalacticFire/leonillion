import type { Edition } from '../types.ts';
import { MAX_POINTS, scoreSheet } from '../game/scoring.ts';
import {
  escapeHtml,
  formatEditionNumber,
  renderEraBadge,
  renderFooter,
  renderMuteButton,
  renderStarRow,
  renderWordmark,
} from './shared.ts';

export interface ChallengeIntroOpts {
  edition: Edition;
  theirAnswerIds: (string | null)[];
  muted: boolean;
  resumeRoundIndex: number | null;
}

export function renderChallengeIntroScreen(opts: ChallengeIntroOpts): string {
  const { edition, theirAnswerIds, muted, resumeRoundIndex } = opts;
  const target = scoreSheet(edition, theirAnswerIds);
  const previewCat = edition.categories[resumeRoundIndex ?? 0];
  const roundLabel = `DISPATCH 0${(resumeRoundIndex ?? 0) + 1}/0${edition.categories.length}`;
  const btnText = resumeRoundIndex !== null ? 'Resume challenge' : 'Start · 20s';

  return `<div class="shell shell-intro">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">${escapeHtml(edition.title.toUpperCase())} · ${escapeHtml(formatEditionNumber(edition.number))}</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    <main class="main-stage">
      <section class="challenge-target-card slip-enter" data-testid="challenge-target" aria-label="Incoming challenge">
        <span class="target-eyebrow">INCOMING DISPATCH CHALLENGE</span>
        <div class="target-score-row">
          <span class="target-score">${target.total}/${MAX_POINTS}</span>
          ${renderStarRow(target.stars, { size: 'md' })}
        </div>
        <p class="target-sealed">Their answers stay sealed until you finish.</p>
      </section>

      <section class="dispatch-slip slip-intro slip-enter" aria-label="First prompt preview">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">${roundLabel}</span>
          <div class="meta-right">
            ${renderEraBadge(previewCat.era)}
            <span class="mono-kicker">${escapeHtml(previewCat.label)}</span>
          </div>
        </div>
        <h1 class="prompt-heading" data-testid="prompt">${escapeHtml(previewCat.prompt)}</h1>
        <p class="prompt-scope">${escapeHtml(previewCat.scope)}</p>
        <div class="slip-divider" aria-hidden="true"></div>
        <div class="intro-stars-wrap">
          ${renderStarRow(0, { testId: 'header-stars', size: 'md' })}
          <p class="scoring-line" data-testid="scoring-line">Rarer answers score more. Deep cuts earn a ★.</p>
        </div>
        <button type="button" class="btn btn-primary btn-start" data-testid="start" data-action="start">
          ${escapeHtml(btnText)}
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
