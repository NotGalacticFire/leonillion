import type { Answer, Edition, RunState, Tier } from '../types.ts';
import { TIER_POINTS } from '../game/scoring.ts';
import {
  escapeHtml,
  renderEraBadge,
  renderFooter,
  renderLiveScore,
  renderMuteButton,
  renderStarRow,
} from './shared.ts';

export interface HeatZone {
  tier: Tier;
  code: string;
  region: string;
  sublabel: string;
  points: number;
  star: boolean;
}

export const HEAT_ZONES: readonly HeatZone[] = [
  {
    tier: 'familiar',
    code: 'MILE 25',
    region: 'Ocean Beach Strip',
    sublabel: 'Familiar',
    points: 25,
    star: false,
  },
  {
    tier: 'fan-pick',
    code: 'MILE 50',
    region: 'Leonida Keys Causeway',
    sublabel: 'Fan Pick',
    points: 50,
    star: false,
  },
  {
    tier: 'deep-cut',
    code: 'MILE 75',
    region: 'Grassrivers Blackwater',
    sublabel: 'Deep Cut ★',
    points: 75,
    star: true,
  },
  {
    tier: 'legendary',
    code: 'MILE 100',
    region: 'Mount Kalaga Off-Grid',
    sublabel: 'Legendary ★',
    points: 100,
    star: true,
  },
] as const;

export function getHeatZoneIndex(tier: Tier): number {
  return Math.max(0, HEAT_ZONES.findIndex((z) => z.tier === tier));
}

export function getHeatRunDurationMs(tier: Tier): number {
  switch (tier) {
    case 'familiar':
      return 1020;
    case 'fan-pick':
      return 1260;
    case 'deep-cut':
      return 1500;
    case 'legendary':
      return 1720;
  }
}

export interface HeatRunRenderOpts {
  edition: Edition;
  run: RunState;
  answer: Answer;
  prevTotal: number;
  prevStars: number;
  muted: boolean;
}

export function renderHeatRunScreen(opts: HeatRunRenderOpts): string {
  const { edition, run, answer, prevTotal, prevStars, muted } = opts;
  const cat = edition.categories[run.roundIndex];

  const zonesHtml = HEAT_ZONES.map(
    (z, i) => `<div class="heat-zone heat-zone-${z.tier}" data-heat-zone="${i}">
      <div class="heat-zone-node" aria-hidden="true"></div>
      <div class="heat-zone-copy">
        <span class="heat-zone-code">${z.code}</span>
        <strong class="heat-zone-region">${escapeHtml(z.region)}</strong>
      </div>
      <div class="heat-zone-right">
        <span class="heat-zone-tier">${escapeHtml(z.sublabel)}</span>
        <span class="heat-zone-pts">+${z.points}</span>
      </div>
    </div>`
  ).join('');

  return `<div class="shell shell-heat">
    <header class="top-bar top-bar-compact">
      <div class="round-progress">
        <span class="round-pill">${run.roundIndex + 1}/${edition.categories.length}</span>
        ${renderStarRow(prevStars, { testId: 'header-stars', size: 'sm' })}
      </div>
      <div class="top-bar-right">
        ${renderLiveScore(prevTotal)}
        ${renderMuteButton(muted)}
      </div>
    </header>

    <main class="main-stage">
      <section
        class="heat-run-card"
        data-testid="heat-run"
        data-target-tier="${answer.tier}"
        data-action="skip-heat-run"
        role="button"
        tabindex="0"
        aria-label="Scanning Leonida heat level for ${escapeHtml(answer.name)}. Tap to skip animation."
      >
        <div class="heat-police-bar" aria-hidden="true"></div>
        <div class="heat-spotlight" aria-hidden="true"></div>

        <div class="heat-head-row">
          <span class="heat-kicker">LEONIDA HEAT RADAR</span>
          ${renderEraBadge(cat.era)}
        </div>

        <div class="leonida-plate">
          <span class="plate-state">LEONIDA · SUNSHINE STATE</span>
          <strong class="plate-answer">${escapeHtml(answer.name)}</strong>
        </div>

        <div class="heat-meter-header">
          <span class="heat-status-text" data-heat-status>CRUISING OCEAN BEACH…</span>
          <span class="heat-pts-live" data-heat-pts>+0</span>
        </div>

        <div class="heat-track-wrap" data-heat-track>
          <div class="heat-rail" aria-hidden="true">
            <div class="heat-rail-fill" data-heat-rail-fill></div>
          </div>
          <div class="heat-car-marker" data-heat-marker aria-hidden="true">
            <span class="car-taillights"></span>
          </div>
          <div class="heat-zones">${zonesHtml}</div>
        </div>

        <p class="heat-skip-hint">Tap anywhere to reveal immediately</p>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}

export interface HeatRunDriverOpts {
  root: HTMLElement;
  tier: Tier;
  prevTotal: number;
  onZoneCross: (zoneIdx: number) => void;
  onComplete: () => void;
}

const ZONE_STATUS_LINES = [
  'CRUISING OCEAN BEACH…',
  'SPEEDING OVER THE KEYS CAUSEWAY…',
  'CHOPPER UP · GRASSRIVERS HEAT ★',
  'MOST WANTED · MOUNT KALAGA MYTH ★',
];

/**
 * Drive the 60fps requestAnimationFrame Leonida Heat Run gauge.
 * Returns a cancel function (called if user taps to skip or navigates away).
 */
export function startHeatRunAnimation(opts: HeatRunDriverOpts): () => void {
  const { root, tier, prevTotal, onZoneCross, onComplete } = opts;
  const targetIdx = getHeatZoneIndex(tier);
  const targetPoints = TIER_POINTS[tier];
  const durationMs = getHeatRunDurationMs(tier);

  const card = root.querySelector<HTMLElement>('[data-testid="heat-run"]');
  const track = root.querySelector<HTMLElement>('[data-heat-track]');
  const marker = root.querySelector<HTMLElement>('[data-heat-marker]');
  const railFill = root.querySelector<HTMLElement>('[data-heat-rail-fill]');
  const ptsEl = root.querySelector<HTMLElement>('[data-heat-pts]');
  const statusEl = root.querySelector<HTMLElement>('[data-heat-status]');
  const liveScoreEl = root.querySelector<HTMLElement>('[data-testid="live-score"]');
  const zoneEls = Array.from(root.querySelectorAll<HTMLElement>('[data-heat-zone]'));

  if (!card || !track || !marker || zoneEls.length === 0) {
    onComplete();
    return () => {};
  }

  let rafId = 0;
  let holdTimer: number | null = null;
  let cancelled = false;
  let lastZoneCrossed = -1;

  const trackRect = track.getBoundingClientRect();
  const zoneCenters = zoneEls.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top - trackRect.top + r.height / 2;
  });
  const startY = Math.max(8, (zoneCenters[0] ?? 24) - 18);
  const endY = zoneCenters[targetIdx] ?? startY;
  const totalHeight = Math.max(1, trackRect.height);

  const start = performance.now();

  const frame = (now: number) => {
    if (cancelled) return;
    const rawT = Math.min(1, (now - start) / durationMs);
    // Smooth ease-out quartic acceleration then crisp lock-in
    const eased = 1 - Math.pow(1 - rawT, 4);

    const currY = startY + (endY - startY) * eased;
    marker.style.transform = `translate3d(0, ${currY.toFixed(1)}px, 0)`;

    if (railFill) {
      const fillRatio = Math.max(0.04, Math.min(1, currY / totalHeight));
      railFill.style.transform = `scaleY(${fillRatio.toFixed(4)})`;
    }

    const currPts = Math.round(targetPoints * eased);
    if (ptsEl) ptsEl.textContent = `+${currPts}`;
    if (liveScoreEl) liveScoreEl.textContent = String(prevTotal + currPts);

    // Light up each zone as the marker crosses its vertical center
    for (let i = 0; i <= targetIdx; i++) {
      if (currY >= (zoneCenters[i] ?? 0) - 8 && i > lastZoneCrossed) {
        lastZoneCrossed = i;
        zoneEls[i]?.classList.add('is-passed');
        if (statusEl) statusEl.textContent = ZONE_STATUS_LINES[i] ?? ZONE_STATUS_LINES[0];
        if (i >= 2) {
          card.classList.add('is-police-heat');
        }
        onZoneCross(i);
      }
    }

    if (rawT < 1) {
      rafId = window.requestAnimationFrame(frame);
    } else {
      zoneEls[targetIdx]?.classList.add('is-landed');
      if (ptsEl) ptsEl.textContent = `+${targetPoints}`;
      if (liveScoreEl) liveScoreEl.textContent = String(prevTotal + targetPoints);
      holdTimer = window.setTimeout(() => {
        if (!cancelled) onComplete();
      }, 260);
    }
  };

  rafId = window.requestAnimationFrame(frame);

  return () => {
    cancelled = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (holdTimer !== null) window.clearTimeout(holdTimer);
  };
}
