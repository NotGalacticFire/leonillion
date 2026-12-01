import type { Category, Edition } from '../../types.ts';
import { VI_CATEGORIES } from '../categories/gta6.ts';
import { SERIES_CATEGORIES } from '../categories/series.ts';
import { FIRST_DISPATCH_V1 } from './first-dispatch-v1.ts';

export const LAUNCH_DATE = '2026-12-01';

/** Optional hand-authored date overrides (matched by activeFrom === YYYY-MM-DD). */
export const CUSTOM_EDITIONS: Edition[] = [];

/** Preserved legacy editions so previously shared #c= links never break. */
export const LEGACY_EDITIONS: Edition[] = [FIRST_DISPATCH_V1];

export const ALL_CATEGORIES: Category[] = [...VI_CATEGORIES, ...SERIES_CATEGORIES];

const DAILY_ID_RE = /^daily-(\d{4}-\d{2}-\d{2})$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const seriesById = new Map<string, Category>(SERIES_CATEGORIES.map((c) => [c.id, c]));
const viById = new Map<string, Category>(VI_CATEGORIES.map((c) => [c.id, c]));

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function daysBetween(startIso: string, endIso: string): number {
  const [y1, m1, d1] = startIso.split('-').map(Number);
  const [y2, m2, d2] = endIso.split('-').map(Number);
  return Math.floor((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface CyclePlan {
  viOrder: Category[]; // length 3
  seriesBlocks: Category[][]; // 3 blocks of 4
}

const cycleCache = new Map<number, CyclePlan>();

function getCyclePlan(cycle: number): CyclePlan {
  const cached = cycleCache.get(cycle);
  if (cached) return cached;

  if (cycle <= 0) {
    // Hand-tuned launch 3-day cycle: zero repeats across Days 1-3, flagship Day 1 opener.
    const plan: CyclePlan = {
      viOrder: [
        viById.get('vi-regions')!,
        viById.get('vi-cast')!,
        viById.get('vi-trailer-music')!,
      ],
      seriesBlocks: [
        [
          seriesById.get('protagonists')!,
          seriesById.get('sa-radio')!,
          seriesById.get('gtav-heists')!,
          seriesById.get('niko-hangouts')!,
        ],
        [
          seriesById.get('sa-regions')!,
          seriesById.get('vc-neighborhoods')!,
          seriesById.get('gta-antagonists')!,
          seriesById.get('gta-brands')!,
        ],
        [
          seriesById.get('gtav-radio')!,
          seriesById.get('vc-radio')!,
          seriesById.get('sa-gangs')!,
          seriesById.get('gta3-gangs')!,
        ],
      ],
    };
    cycleCache.set(0, plan);
    return plan;
  }

  const prev = getCyclePlan(cycle - 1);
  const prevLastViId = prev.viOrder[2].id;
  const prevLastSeriesIds = new Set(prev.seriesBlocks[2].map((c) => c.id));

  const rng = mulberry32(Math.imul(cycle + 1, 0x9e3779b9));

  // Permute the 3 GTA VI categories ensuring slot 0 != previous cycle's slot 2
  const viOrder = shuffleWithRng(VI_CATEGORIES, rng);
  if (viOrder[0].id === prevLastViId) {
    const first = viOrder.shift()!;
    viOrder.push(first);
  }

  // Partition 12 series categories into 3 non-overlapping 4-item blocks where
  // block 0 shares ZERO categories with prevLastSeriesIds
  const shuffledSeries = shuffleWithRng(SERIES_CATEGORIES, rng);
  const nonOverlap = shuffledSeries.filter((c) => !prevLastSeriesIds.has(c.id));
  const overlap = shuffledSeries.filter((c) => prevLastSeriesIds.has(c.id));

  const block0 = nonOverlap.slice(0, 4);
  const rest = shuffleWithRng([...nonOverlap.slice(4), ...overlap], rng);
  const block1 = rest.slice(0, 4);
  const block2 = rest.slice(4, 8);

  const plan: CyclePlan = {
    viOrder,
    seriesBlocks: [block0, block1, block2],
  };
  cycleCache.set(cycle, plan);
  return plan;
}

/**
 * Deterministically build the 5-prompt Daily Dispatch for any YYYY-MM-DD date.
 * Always contains 1 GTA VI–only category + 4 All-GTA series categories,
 * with zero category repeats on consecutive days.
 */
export function buildDailyEdition(dateStr: string): Edition {
  const effectiveDate = dateStr < LAUNCH_DATE ? LAUNCH_DATE : dateStr;
  const dayOffset = Math.max(0, daysBetween(LAUNCH_DATE, effectiveDate));
  const cycle = Math.floor(dayOffset / 3);
  const slot = dayOffset % 3;

  const plan = getCyclePlan(cycle);
  const viCategory = plan.viOrder[slot];
  const seriesFour = plan.seriesBlocks[slot];

  // Place Round 1 as an approachable All-GTA opener, and insert the GTA VI spotlight at slot 2, 3, or 4
  const viInsertIdx = dayOffset === 0 ? 1 : 1 + (dayOffset % 3);
  const categories: Category[] = [...seriesFour];
  categories.splice(viInsertIdx, 0, viCategory);

  const number = dayOffset + 1;
  const title =
    number === 1 ? 'First Dispatch' : `Dispatch #${String(number).padStart(3, '0')}`;

  return {
    id: `daily-${effectiveDate}`,
    title,
    number,
    activeFrom: effectiveDate,
    frozenAt: LAUNCH_DATE,
    categories,
  };
}

export function getActiveEdition(
  now: Date = new Date(),
  customEditions: Edition[] = CUSTOM_EDITIONS
): Edition {
  const today = formatLocalDate(now);
  const override = customEditions.find((e) => e.activeFrom === today);
  if (override) return override;
  return buildDailyEdition(today);
}

export function getEdition(
  id: string,
  customEditions: Edition[] = CUSTOM_EDITIONS
): Edition | undefined {
  const custom = customEditions.find((e) => e.id === id);
  if (custom) return custom;

  const legacy = LEGACY_EDITIONS.find((e) => e.id === id);
  if (legacy) return legacy;

  const m = DAILY_ID_RE.exec(id);
  if (m && isValidIsoDate(m[1])) {
    return buildDailyEdition(m[1]);
  }
  return undefined;
}

/** Default exported list for validation scripts & tests. */
export const EDITIONS: Edition[] = [buildDailyEdition(LAUNCH_DATE), ...CUSTOM_EDITIONS];
