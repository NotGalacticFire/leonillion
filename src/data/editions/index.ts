import type { Category, Edition } from '../../types.ts';
import { VI_CATEGORIES as HAND_VI } from '../categories/gta6.ts';
import { SERIES_CATEGORIES as HAND_SERIES } from '../categories/series.ts';
import { IMPORTED_CATEGORIES } from '../categories/imported/index.ts';

/** Daily bank by era: hand-written launch categories plus imported batches. */
export const VI_CATEGORIES: Category[] = [
  ...HAND_VI,
  ...IMPORTED_CATEGORIES.filter((c) => c.era === 'gta6'),
];
export const SERIES_CATEGORIES: Category[] = [
  ...HAND_SERIES,
  ...IMPORTED_CATEGORIES.filter((c) => c.era === 'series'),
];
import { FIRST_DISPATCH_V1 } from './first-dispatch-v1.ts';

export const LAUNCH_DATE = '2026-12-01';

export type DailyTrack = 'all' | 'gta6';

/** Optional hand-authored date overrides (matched by activeFrom === YYYY-MM-DD). */
export const CUSTOM_EDITIONS: Edition[] = [];

/** Preserved legacy editions so previously shared #c= links never break. */
export const LEGACY_EDITIONS: Edition[] = [FIRST_DISPATCH_V1];

export const ALL_CATEGORIES: Category[] = [...VI_CATEGORIES, ...SERIES_CATEGORIES];

/**
 * Categories that existed at launch. They have no `addedOn` and were always in the
 * daily rotation. Any category NOT in this list must declare `addedOn` (enforced by
 * `npm run validate`). Never add to this list.
 */
export const LAUNCH_CATEGORY_IDS: readonly string[] = [
  'vi-regions', 'vi-cast', 'vi-radio', 'vi-districts', 'vi-trailer-music',
  'vi-counties-keys', 'vi-venues-brands', 'vi-celebrity-hosts',
  'protagonists', 'sa-radio', 'gtav-heists', 'vc-neighborhoods', 'niko-hangouts',
  'sa-regions', 'vc-radio', 'gtav-radio', 'gta-antagonists', 'sa-gangs', 'gta-brands', 'gta3-gangs',
];

/** Categories allowed in a daily dispatch on `isoDate` (keeps past days frozen). */
export function categoriesAvailableOn(cats: readonly Category[], isoDate: string): Category[] {
  return cats.filter((c) => !c.addedOn || c.addedOn <= isoDate);
}

export function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

const DAILY_ID_RE = /^daily-(\d{4}-\d{2}-\d{2})$/;
const VI_DAILY_ID_RE = /^vi-daily-(\d{4}-\d{2}-\d{2})$/;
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

  const cycleStart = addDaysIso(LAUNCH_DATE, cycle * 3);
  const viPool = shuffleWithRng(categoriesAvailableOn(VI_CATEGORIES, cycleStart), rng);
  if (viPool[0].id === prevLastViId) {
    const first = viPool.shift()!;
    viPool.push(first);
  }
  const viOrder = viPool.slice(0, 3);

  const shuffledSeries = shuffleWithRng(categoriesAvailableOn(SERIES_CATEGORIES, cycleStart), rng);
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
 * Deterministically build the 5-prompt All-GTA Daily Dispatch (`daily-YYYY-MM-DD`).
 * Contains 1 GTA VI–only category + 4 All-GTA series categories, zero consecutive-day repeats.
 */
/** Launch-era All-GTA schedule (used for dates before SCHEDULE_V2_FROM; never change it). */
function legacyDailyCategories(dayOffset: number): Category[] {
  const cycle = Math.floor(dayOffset / 3);
  const slot = dayOffset % 3;
  const plan = getCyclePlan(cycle);
  const viCategory = plan.viOrder[slot];
  const seriesFour = plan.seriesBlocks[slot];
  const viInsertIdx = dayOffset === 0 ? 1 : 1 + (dayOffset % 3);
  const categories: Category[] = [...seriesFour];
  categories.splice(viInsertIdx, 0, viCategory);
  return categories;
}

/**
 * From this date on, both daily tracks come from ONE least-recently-used schedule: each day takes
 * the categories that have gone longest unused (across both modes), and a category is never in
 * the All GTA and GTA VI dispatches on the same day. Earlier dates keep the launch schedule.
 */
export const SCHEDULE_V2_FROM = '2026-12-03';

interface DayPlan {
  all: Category[];
  vi: Category[];
}
const v2Plans: DayPlan[] = [];
const v2LastUsed = new Map<string, number>();
let v2Initialised = false;

function v2Plan(date: string): DayPlan {
  if (!v2Initialised) {
    v2Initialised = true;
    // Seed "last used" from the two launch-schedule days right before the switch.
    for (const back of [2, 1]) {
      const d = addDaysIso(SCHEDULE_V2_FROM, -back);
      if (d < LAUNCH_DATE) continue;
      const offset = daysBetween(LAUNCH_DATE, d);
      for (const c of [...legacyDailyCategories(offset), ...getViDailyCategories(offset)]) {
        v2LastUsed.set(c.id, offset);
      }
    }
  }
  const k = daysBetween(SCHEDULE_V2_FROM, date);
  while (v2Plans.length <= k) {
    const day = addDaysIso(SCHEDULE_V2_FROM, v2Plans.length);
    const offset = daysBetween(LAUNCH_DATE, day);
    const rng = mulberry32(Math.imul(offset + 7, 0x2c1b3c6d));
    // Random tie-break, then oldest first (Array.sort is stable).
    const byAge = (pool: Category[]) =>
      shuffleWithRng(pool, rng).sort(
        (a, b) => (v2LastUsed.get(a.id) ?? -1e9) - (v2LastUsed.get(b.id) ?? -1e9)
      );
    const vi = byAge(categoriesAvailableOn(VI_CATEGORIES, day));
    const series = byAge(categoriesAvailableOn(SERIES_CATEGORIES, day));

    const viDaily = shuffleWithRng(vi.slice(0, 5), rng);
    const allVi = vi[5] ?? vi[vi.length - 1];
    const allSeries = shuffleWithRng(series.slice(0, 4), rng);
    const all = [...allSeries];
    all.splice(1 + (offset % 3), 0, allVi);

    for (const c of [...viDaily, ...all]) v2LastUsed.set(c.id, offset);
    v2Plans.push({ all, vi: viDaily });
  }
  return v2Plans[k];
}

export function buildDailyEdition(dateStr: string): Edition {
  const effectiveDate = dateStr < LAUNCH_DATE ? LAUNCH_DATE : dateStr;
  const dayOffset = Math.max(0, daysBetween(LAUNCH_DATE, effectiveDate));
  const categories =
    effectiveDate >= SCHEDULE_V2_FROM ? v2Plan(effectiveDate).all : legacyDailyCategories(dayOffset);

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

const viDayCache = new Map<number, Category[]>();

function getViDailyCategories(dayOffset: number): Category[] {
  const cached = viDayCache.get(dayOffset);
  if (cached) return cached;

  if (dayOffset <= 0) {
    const launchFive: Category[] = [
      viById.get('vi-regions')!,
      viById.get('vi-cast')!,
      viById.get('vi-radio')!,
      viById.get('vi-districts')!,
      viById.get('vi-trailer-music')!,
    ];
    viDayCache.set(0, launchFive);
    return launchFive;
  }

  const prev = getViDailyCategories(dayOffset - 1);
  const prevOpenerId = prev[0].id;
  const prevSet = new Set(prev.map((c) => c.id));

  // Prioritize the 3 GTA VI categories NOT shown yesterday, plus 2 rotated categories
  const rng = mulberry32(Math.imul(dayOffset + 101, 0x85ebca6b));
  const pool = categoriesAvailableOn(VI_CATEGORIES, addDaysIso(LAUNCH_DATE, dayOffset));
  const fresh = shuffleWithRng(
    pool.filter((c) => !prevSet.has(c.id)),
    rng
  );
  const carry = shuffleWithRng(
    pool.filter((c) => prevSet.has(c.id)),
    rng
  );
  // Up to 5 categories not shown yesterday, topped up from yesterday's if the pool is small.
  // (Same RNG calls as before whenever fresh.length <= 5, so published days never change.)
  const pickedFresh = fresh.slice(0, 5);
  const chosen = shuffleWithRng(
    [...pickedFresh, ...carry.slice(0, Math.max(0, 5 - pickedFresh.length))],
    rng
  );
  if (chosen[0].id === prevOpenerId) {
    const first = chosen.shift()!;
    chosen.push(first);
  }
  viDayCache.set(dayOffset, chosen);
  return chosen;
}

/**
 * Deterministically build the dedicated 5-prompt GTA VI–Only Daily Dispatch (`vi-daily-YYYY-MM-DD`).
 * Every single round is 100% GTA VI / State of Leonida.
 */
export function buildViDailyEdition(dateStr: string): Edition {
  const effectiveDate = dateStr < LAUNCH_DATE ? LAUNCH_DATE : dateStr;
  const dayOffset = Math.max(0, daysBetween(LAUNCH_DATE, effectiveDate));
  const categories =
    effectiveDate >= SCHEDULE_V2_FROM ? v2Plan(effectiveDate).vi : getViDailyCategories(dayOffset);
  const number = dayOffset + 1;
  const title =
    number === 1 ? 'Leonida #001' : `Leonida #${String(number).padStart(3, '0')}`;

  return {
    id: `vi-daily-${effectiveDate}`,
    title,
    number,
    activeFrom: effectiveDate,
    frozenAt: LAUNCH_DATE,
    categories,
  };
}

export function getActiveEdition(
  now: Date = new Date(),
  track: DailyTrack = 'all',
  customEditions: Edition[] = CUSTOM_EDITIONS
): Edition {
  const today = formatLocalDate(now);
  if (track === 'gta6') {
    return buildViDailyEdition(today);
  }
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

  const mAll = DAILY_ID_RE.exec(id);
  if (mAll && isValidIsoDate(mAll[1])) {
    return buildDailyEdition(mAll[1]);
  }

  const mVi = VI_DAILY_ID_RE.exec(id);
  if (mVi && isValidIsoDate(mVi[1])) {
    return buildViDailyEdition(mVi[1]);
  }

  return undefined;
}

/** Default exported list for validation scripts & tests. */
export const EDITIONS: Edition[] = [
  buildDailyEdition(LAUNCH_DATE),
  buildViDailyEdition(LAUNCH_DATE),
  ...CUSTOM_EDITIONS,
];
