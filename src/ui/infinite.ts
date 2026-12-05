import type { Edition, InfiniteBestStats, InfiniteFilter, InfiniteSet, RunState } from '../types.ts';
import { MAX_POINTS, TIER_LABEL, scoreSheet } from '../game/scoring.ts';
import {
  escapeHtml,
  renderAllAnswersDrawer,
  renderEraBadge,
  renderFooter,
  renderModeBar,
  renderMuteButton,
  renderStarRow,
  renderWordmark,
} from './shared.ts';

export interface InfiniteScreenOpts {
  filter: InfiniteFilter;
  best: InfiniteBestStats;
  set: InfiniteSet | null;
  edition: Edition | null;
  run: RunState | null;
  muted: boolean;
  loading: boolean;
  error: string;
  notice: string;
  shareStatus: string;
}

function renderFilterToggle(active: InfiniteFilter, disabled: boolean): string {
  const btn = (filter: InfiniteFilter, label: string) => `<button
      type="button"
      class="inf-filter-btn${active === filter ? ' is-active' : ''}"
      data-testid="inf-filter-${filter === 'gta6' ? 'gta6' : 'all'}"
      data-action="set-inf-filter"
      data-filter="${filter}"
      aria-pressed="${active === filter}"
      ${disabled ? 'disabled' : ''}
    >${label}</button>`;
  return `<div class="inf-filter-bar" role="group" aria-label="Infinite category pool">
    ${btn('gta6', 'GTA VI Only (Leonida)')}
    ${btn('all', 'All GTA Series')}
  </div>`;
}

function renderBestBar(best: InfiniteBestStats): string {
  return `<div class="stats-bar" data-testid="inf-best-bar">
    <span>BEST SET <strong>${best.bestSetScore}</strong></span>
    <span aria-hidden="true">·</span>
    <span>SETS <strong>${best.setsPlayed}</strong></span>
    <span aria-hidden="true">·</span>
    <span>LIFETIME <strong>${best.totalPoints}</strong> PTS · <strong>${best.totalStars}</strong> ★</span>
  </div>`;
}

function renderDealCard(opts: InfiniteScreenOpts): string {
  const pool = opts.filter === 'gta6' ? 'GTA VI' : 'every GTA game';
  return `<section class="dispatch-slip slip-intro slip-enter" data-testid="infinite-home" aria-label="Infinite Mode">
      <div class="slip-glare" aria-hidden="true"></div>
      <div class="slip-edge" aria-hidden="true"></div>
      <div class="slip-meta-row">
        <span class="stamp-label">INFINITE ∞</span>
        <span class="mono-kicker">5 PROMPTS · 20S EACH</span>
      </div>
      <h1 class="prompt-heading">Deal yourself a fresh set.</h1>
      <p class="prompt-scope">Five prompts from ${escapeHtml(pool)}, played like the daily dispatch. Categories you've had in any Infinite set, or in daily dispatches you finished while signed in, aren't dealt again while unseen ones remain. If this pool runs low, the set says how many are repeats.</p>
      <div class="slip-divider" aria-hidden="true"></div>
      <button type="button" class="btn btn-primary btn-start" data-testid="infinite-deal" data-action="infinite-deal" ${opts.loading ? 'disabled' : ''}>
        ${opts.loading ? 'Dealing…' : 'Deal a Set · 5 Prompts'}
      </button>
      ${opts.error ? `<p class="feedback-line is-error" data-testid="infinite-error" role="alert">${escapeHtml(opts.error)}</p>` : ''}
    </section>`;
}

/** Honest exhaustion copy: how many are new vs repeats, with no promise about future supply. */
function renderExhaustionNote(set: InfiniteSet): string {
  const total = set.categories.length;
  const fresh = typeof set.freshCount === 'number' ? Math.max(0, Math.min(total, set.freshCount)) : null;
  const repeats = fresh === null ? null : total - fresh;
  const lead =
    fresh === null
      ? 'Not enough unseen categories remain in this pool for a full set, so it includes repeats.'
      : fresh === 0
        ? `You've played every category in this pool, so all ${total} here are repeats (the ones you saw longest ago).`
        : `Only ${fresh} unseen ${fresh === 1 ? 'category was' : 'categories were'} left in this pool, so this set adds ${repeats} ${repeats === 1 ? 'repeat' : 'repeats'} you saw longest ago.`;
  return `${escapeHtml(lead)} Your history is kept, and unseen categories always come first when there are any.`;
}

function renderSetIntroCard(set: InfiniteSet, edition: Edition): string {
  const first = edition.categories[0];
  return `<section class="dispatch-slip slip-intro slip-enter" data-testid="infinite-set-intro" aria-label="Infinite set ${set.number}">
      <div class="slip-glare" aria-hidden="true"></div>
      <div class="slip-edge" aria-hidden="true"></div>
      <div class="slip-meta-row">
        <span class="stamp-label">SET #${String(set.number).padStart(2, '0')} · 1/5</span>
        <div class="meta-right">
          ${renderEraBadge(first.era)}
          <span class="mono-kicker">${escapeHtml(first.label)}</span>
        </div>
      </div>
      <h1 class="prompt-heading" data-testid="prompt">${escapeHtml(first.prompt)}</h1>
      <p class="prompt-scope">${escapeHtml(first.scope)}</p>
      ${set.reshuffled ? `<p class="inf-reshuffle-note" data-testid="inf-reshuffled">${renderExhaustionNote(set)}</p>` : ''}
      <div class="slip-divider" aria-hidden="true"></div>
      <div class="intro-stars-wrap">
        ${renderStarRow(0, { size: 'lg' })}
        <p class="scoring-line" data-testid="scoring-line">Rarer answers score more. Deep Cuts earn a star.</p>
      </div>
      <button type="button" class="btn btn-primary btn-start" data-testid="start" data-action="start">
        Start Set · 20s
      </button>
    </section>`;
}

function renderSummaryCard(opts: InfiniteScreenOpts, set: InfiniteSet, edition: Edition, run: RunState): string {
  const answerIds = edition.categories.map((_, i) => run.rounds[i]?.answerId ?? null);
  const scored = scoreSheet(edition, answerIds);
  const rows = scored.rows
    .map(
      (row) => `<li class="inf-row">
        <span class="inf-row-label">${escapeHtml(row.categoryLabel)}</span>
        <span class="inf-row-answer">${row.answer ? escapeHtml(row.answer.name) : '<em>No answer</em>'}</span>
        <span class="inf-row-points">${row.tier ? escapeHtml(TIER_LABEL[row.tier]) + ' · ' : ''}+${row.points}${row.star ? ' ★' : ''}</span>
      </li>`
    )
    .join('');
  return `<section class="dispatch-slip slip-final slip-enter" data-testid="infinite-slip" aria-label="Set ${set.number} results">
      <div class="slip-glare" aria-hidden="true"></div>
      <div class="slip-vi-band">
        <span class="slip-vi-title">INFINITE · SET #${String(set.number).padStart(2, '0')}</span>
        <span class="slip-vi-edition">${set.filter === 'gta6' ? 'GTA VI Only' : 'All GTA'}</span>
      </div>
      <div class="slip-total-block">
        <div class="slip-total-value" data-testid="infinite-total" data-target-total="${scored.total}">${scored.total}/${MAX_POINTS}</div>
        ${renderStarRow(scored.stars, { size: 'md', testId: 'infinite-stars' })}
      </div>
      <ol class="inf-rows">${rows}</ol>
      <div class="slip-actions">
        <button type="button" class="btn btn-primary" data-testid="infinite-next-set" data-action="infinite-deal" ${opts.loading ? 'disabled' : ''}>
          ${opts.loading ? 'Dealing…' : 'Next Set · 5 Prompts'}
        </button>
        <button type="button" class="btn btn-secondary" data-testid="copy-link" data-action="infinite-share">Copy Score</button>
      </div>
      ${opts.shareStatus ? `<p class="share-status-note" role="status">${escapeHtml(opts.shareStatus)}</p>` : ''}
      ${opts.error ? `<p class="feedback-line is-error" data-testid="infinite-error" role="alert">${escapeHtml(opts.error)}</p>` : ''}
      ${renderAllAnswersDrawer(edition)}
    </section>`;
}

/** Infinite Mode outside a live round: deal screen, set intro, or set summary. */
export function renderInfiniteScreen(opts: InfiniteScreenOpts): string {
  const { set, edition, run } = opts;
  let card: string;
  let chip = 'INFINITE MODE ∞';
  if (set && edition && run && run.phase === 'done') {
    card = renderSummaryCard(opts, set, edition, run);
    chip = 'INFINITE SUMMARY';
  } else if (set && edition && run && run.phase === 'intro') {
    card = renderSetIntroCard(set, edition);
  } else {
    card = renderDealCard(opts);
  }

  return `<div class="shell shell-intro">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip" data-testid="edition-chip">${chip}</span>
      </div>
      ${renderMuteButton(opts.muted)}
    </header>

    ${renderModeBar('infinite', true)}
    ${opts.notice ? `<div class="daily-toast" role="status">${escapeHtml(opts.notice)}</div>` : ''}
    ${renderBestBar(opts.best)}
    ${renderFilterToggle(opts.filter, opts.loading)}

    <main class="main-stage">
      ${card}
    </main>

    ${renderFooter()}
  </div>`;
}
