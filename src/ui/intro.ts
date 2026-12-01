import type { Edition } from '../types.ts';
import {
  escapeHtml,
  formatEditionNumber,
  renderFooter,
  renderMuteButton,
  renderStarRow,
  renderWordmark,
} from './shared.ts';

export function renderIntroScreen(edition: Edition, muted: boolean): string {
  const firstCat = edition.categories[0];

  return `<div class="shell shell-intro">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip">${escapeHtml(edition.title.toUpperCase())} · ${escapeHtml(formatEditionNumber(edition.number))}</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    <main class="main-stage">
      <section class="dispatch-slip slip-intro" aria-label="First prompt preview">
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">DISPATCH 01/05</span>
          <span class="mono-kicker">${escapeHtml(firstCat.label)}</span>
        </div>
        <h1 class="prompt-heading" data-testid="prompt">${escapeHtml(firstCat.prompt)}</h1>
        <p class="prompt-scope">${escapeHtml(firstCat.scope)}</p>
        <div class="slip-divider" aria-hidden="true"></div>
        <div class="intro-stars-wrap">
          ${renderStarRow(0, { testId: 'header-stars', size: 'lg' })}
          <p class="scoring-line" data-testid="scoring-line">Rarer answers score more. Deep cuts earn a ★.</p>
        </div>
        <button type="button" class="btn btn-primary btn-start" data-testid="start" data-action="start">
          Start · 20s
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
