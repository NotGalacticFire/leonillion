import type { Edition } from '../types.ts';
import { compareSheets, MAX_POINTS, TIER_LABEL } from '../game/scoring.ts';
import { formatCountdownToMidnight } from './animate.ts';
import {
  escapeHtml,
  formatEditionNumber,
  renderAllAnswersDrawer,
  renderFooter,
  renderMuteButton,
  renderStarRow,
  renderWordmark,
} from './shared.ts';

export interface CompareRenderOpts {
  edition: Edition;
  theirAnswerIds: (string | null)[];
  yourAnswerIds: (string | null)[];
  muted: boolean;
  shareUrl: string | null;
  shareStatus: string;
}

export function renderCompareScreen(opts: CompareRenderOpts): string {
  const { edition, theirAnswerIds, yourAnswerIds, muted, shareUrl, shareStatus } = opts;
  const cmp = compareSheets(edition, theirAnswerIds, yourAnswerIds);

  const diff = cmp.yours.total - cmp.theirs.total;
  const verdict =
    diff > 0
      ? `You win by ${diff}`
      : diff < 0
        ? `They hold the line by ${Math.abs(diff)}`
        : 'Dead heat';

  const roundsHtml = edition.categories
    .map((cat, i) => {
      const theirRow = cmp.theirs.rows[i];
      const yourRow = cmp.yours.rows[i];
      const isMatch = cmp.exactMatches[i];
      const isSwing = cmp.biggestSwingIndex === i && cmp.biggestSwingAmount > 0;

      const badges: string[] = [];
      if (isMatch) {
        badges.push(`<span class="cmp-badge cmp-badge-match">= SAME CALL</span>`);
      }
      if (isSwing) {
        badges.push(
          `<span class="cmp-badge cmp-badge-swing">⚡ BIGGEST SWING · ${cmp.biggestSwingAmount}</span>`
        );
      }

      const theirAns = theirRow.answer ? escapeHtml(theirRow.answer.name) : '—';
      const theirTier = theirRow.tier
        ? `${TIER_LABEL[theirRow.tier]}${theirRow.star ? ' ★' : ''}`
        : 'No score';
      const yourAns = yourRow.answer ? escapeHtml(yourRow.answer.name) : '—';
      const yourTier = yourRow.tier
        ? `${TIER_LABEL[yourRow.tier]}${yourRow.star ? ' ★' : ''}`
        : 'No score';

      return `<article
        class="cmp-round slip-row-cascade${isMatch ? ' is-match' : ''}${isSwing ? ' is-swing' : ''}"
        style="--row-i:${i}"
        data-testid="compare-round-${i}"
        data-match="${isMatch ? 'true' : 'false'}"
        data-swing="${isSwing ? 'true' : 'false'}"
      >
        <div class="cmp-round-head">
          <span class="cmp-round-title"><span class="mono-tag">0${i + 1}</span> ${escapeHtml(cat.label)}${cat.era === 'gta6' ? ' · GTA VI' : ''}</span>
          ${badges.length > 0 ? `<div class="cmp-badges">${badges.join('')}</div>` : ''}
        </div>
        <div class="cmp-pair">
          <div class="cmp-cell cmp-cell-theirs" data-testid="their-cell-${i}">
            <span class="cmp-who">CHALLENGER</span>
            <strong class="cmp-ans">${theirAns}</strong>
            <div class="cmp-cell-foot">
              <span class="cmp-tier">${escapeHtml(theirTier)}</span>
              <span class="cmp-pts">${theirRow.points > 0 ? `+${theirRow.points}` : '0'}</span>
            </div>
          </div>
          <div class="cmp-cell cmp-cell-yours" data-testid="your-cell-${i}">
            <span class="cmp-who">YOU</span>
            <strong class="cmp-ans">${yourAns}</strong>
            <div class="cmp-cell-foot">
              <span class="cmp-tier">${escapeHtml(yourTier)}</span>
              <span class="cmp-pts">${yourRow.points > 0 ? `+${yourRow.points}` : '0'}</span>
            </div>
          </div>
        </div>
      </article>`;
    })
    .join('');

  const shareBoxHtml = shareUrl
    ? `<div class="share-url-box">
        <label class="share-url-label" for="share-url-input">${escapeHtml(shareStatus || 'Your challenge link')}</label>
        <input
          id="share-url-input"
          type="text"
          readonly
          class="share-url-input"
          data-testid="share-url"
          value="${escapeHtml(shareUrl)}"
          aria-label="Your challenge link"
        />
      </div>`
    : shareStatus
      ? `<p class="share-status-note" role="status">${escapeHtml(shareStatus)}</p>`
      : '';

  return `<div class="shell shell-compare" data-testid="compare">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">${escapeHtml(edition.title.toUpperCase())} · ${escapeHtml(formatEditionNumber(edition.number))}</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    <main class="main-stage">
      <section class="dispatch-slip slip-compare slip-enter" aria-label="Head to head showdown">
        <div class="slip-glare" aria-hidden="true"></div>
        <div class="slip-vi-band">
          <span class="slip-vi-title">LEONILLION · SHOWDOWN</span>
          <span class="slip-vi-edition">${escapeHtml(edition.title)}</span>
        </div>

        <div class="cmp-scoreboard">
          <div class="cmp-score-side">
            <span class="cmp-score-who">CHALLENGER</span>
            <span class="cmp-score-num" data-testid="their-total" data-target-total="${cmp.theirs.total}">${cmp.theirs.total}</span>
            <span class="cmp-score-max">/${MAX_POINTS}</span>
            ${renderStarRow(cmp.theirs.stars, { size: 'sm', staggerPop: true })}
          </div>
          <div class="cmp-vs" aria-hidden="true">VS</div>
          <div class="cmp-score-side">
            <span class="cmp-score-who">YOU</span>
            <span class="cmp-score-num" data-testid="your-total" data-target-total="${cmp.yours.total}">${cmp.yours.total}</span>
            <span class="cmp-score-max">/${MAX_POINTS}</span>
            ${renderStarRow(cmp.yours.stars, { size: 'sm', staggerPop: true })}
          </div>
        </div>

        <p class="cmp-verdict">${escapeHtml(verdict)}</p>

        <div class="cmp-rounds">${roundsHtml}</div>

        <p class="next-dispatch-line">
          NEXT DISPATCH IN <strong data-testid="next-dispatch-timer">${formatCountdownToMidnight()}</strong>
        </p>

        <div class="slip-actions">
          <button type="button" class="btn btn-primary" data-testid="challenge" data-action="challenge">
            Challenge them back
          </button>
          <button type="button" class="btn btn-secondary" data-testid="copy-link" data-action="copy-link">
            Copy link
          </button>
        </div>
        <button type="button" class="btn-text-link" data-testid="my-slip" data-action="my-slip">
          My slip
        </button>

        ${shareBoxHtml}
      </section>

      ${renderAllAnswersDrawer(edition)}
    </main>

    ${renderFooter()}
  </div>`;
}
