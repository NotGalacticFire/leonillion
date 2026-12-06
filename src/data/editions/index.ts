import type { Category, Edition } from '../../types.ts';
import { VI_CATEGORIES as HAND_VI } from '../categories/gta6.ts';
import { SERIES_CATEGORIES as HAND_SERIES } from '../categories/series.ts';
import { IMPORTED_CATEGORIES } from '../categories/imported/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../categories/infinite.ts';
import { buildCatalogIdentity } from '../../game/catalogIdentity.ts';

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

/**
 * NO-REPEAT SCHEDULE (v3). From this date on, a daily category (by canonical identity, so renamed or
 * overlapping duplicates count as the same category) is never reused across days or across the
 * All GTA / GTA VI tracks while unused verified categories remain. Fresh categories are taken
 * oldest-`addedOn` first. When a day cannot be filled with fresh ones, the shortfall is filled with
 * the least-recently-used categories and every such slot is listed in `Edition.replays`, which the
 * intro screen discloses. Nothing is silently recycled.
 *
 * Published days must never change: this date must be later than every day production has already
 * served when the code first deploys. `npm run validate` refuses to build while it is less than two
 * days away unless SCHEDULE_V3_SHIPPED is true (flip it in the first commit after the deploy).
 */
export const SCHEDULE_V3_FROM = '2026-12-10';
export const SCHEDULE_V3_SHIPPED = false;

/**
 * Every bundled category in identity order (hand-written launch rows first, then imports, then
 * Infinite-only), so canonical keys are the oldest rows. The Worker appends AI rows after these.
 */
export const BUNDLED_IDENTITY_ORDER: readonly Category[] = [
  ...HAND_VI,
  ...HAND_SERIES,
  ...IMPORTED_CATEGORIES,
  ...INFINITE_ONLY_CATEGORIES,
];
/** Daily-bank categories plus Infinite-only ones: the identity space the daily must not repeat in. */
const DAILY_IDENTITY = buildCatalogIdentity(BUNDLED_IDENTITY_ORDER);

export interface NoRepeatDay {
  date: string;
  all: Category[];
  vi: Category[];
  /** Ids in `all`/`vi` that were used on an earlier day (only when fresh inventory ran out). */
  replays: string[];
}

export interface NoRepeatInput {
  vi: readonly Category[];
  series: readonly Category[];
  canonical: (id: string) => string;
  /** canonical -> last date used before `from` (both tracks). */
  lastUsed: ReadonlyMap<string, string>;
  from: string;
}

/**
 * Pure, incremental no-repeat planner (exported for tests). `plan(date)` returns every day from
 * `from` through `date`; earlier days are never recomputed, so adding categories with a future
 * `addedOn` cannot change a day that has already been planned.
 */
export function createNoRepeatPlanner(input: NoRepeatInput) {
  const lastUsed = new Map(input.lastUsed);
  const everUsed = new Set(input.lastUsed.keys());
  const days: NoRepeatDay[] = [];

  const uniqueByCanonical = (cats: readonly Category[]): Category[] => {
    const seen = new Set<string>();
    const out: Category[] = [];
    for (const c of cats) {
      const key = input.canonical(c.id);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
    return out;
  };

  function planDay(day: string): NoRepeatDay {
    const offset = daysBetween(LAUNCH_DATE, day);
    const rng = mulberry32(Math.imul(offset + 13, 0x27d4eb2f));
    const usedToday = new Set<string>();
    const replays: string[] = [];
    const fresh = (pool: readonly Category[]) =>
      shuffleWithRng(uniqueByCanonical(categoriesAvailableOn(pool, day)), rng)
        .filter((c) => !everUsed.has(input.canonical(c.id)))
        .sort((a, b) => (a.addedOn ?? '').localeCompare(b.addedOn ?? ''));
    const freshVi = fresh(input.vi);
    const freshSeries = fresh(input.series);

    const take = (list: Category[], n: number): Category[] => {
      const out: Category[] = [];
      while (out.length < n && list.length) {
        const c = list.shift()!;
        const key = input.canonical(c.id);
        if (usedToday.has(key)) continue;
        usedToday.add(key);
        out.push(c);
      }
      return out;
    };
    /** Least-recently-used fill for a shortfall; avoids the last two days when possible. */
    const replay = (pool: readonly Category[], n: number): Category[] => {
      if (n <= 0) return [];
      const recentCut = addDaysIso(day, -2);
      const candidates = shuffleWithRng(uniqueByCanonical(categoriesAvailableOn(pool, day)), rng)
        .filter((c) => !usedToday.has(input.canonical(c.id)))
        .sort((a, b) => {
          const la = lastUsed.get(input.canonical(a.id)) ?? '';
          const lb = lastUsed.get(input.canonical(b.id)) ?? '';
          const ra = la >= recentCut ? 1 : 0;
          const rb = lb >= recentCut ? 1 : 0;
          return ra - rb || la.localeCompare(lb);
        });
      const out = take(candidates, n);
      replays.push(...out.map((c) => c.id));
      return out;
    };

    // All GTA takes its single GTA VI slot and four series slots first, then the GTA VI track.
    const allViFresh = take(freshVi, 1);
    const allVi = allViFresh.length ? allViFresh : replay(input.vi, 1);
    const seriesFresh = take(freshSeries, 4);
    const allSeries = shuffleWithRng([...seriesFresh, ...replay(input.series, 4 - seriesFresh.length)], rng);
    const viFresh = take(freshVi, 5);
    const vi = shuffleWithRng([...viFresh, ...replay(input.vi, 5 - viFresh.length)], rng);

    const all = [...allSeries];
    all.splice(1 + (offset % 3), 0, ...allVi);
    for (const c of [...all, ...vi]) {
      const key = input.canonical(c.id);
      lastUsed.set(key, day);
      everUsed.add(key);
    }
    return { date: day, all, vi, replays };
  }

  return {
    plan(date: string): NoRepeatDay[] {
      if (date < input.from) return [];
      while (!days.length || days[days.length - 1].date < date) {
        const next = days.length ? addDaysIso(days[days.length - 1].date, 1) : input.from;
        days.push(planDay(next));
      }
      return days.slice(0, daysBetween(input.from, date) + 1);
    },
  };
}

let v3Planner: ReturnType<typeof createNoRepeatPlanner> | null = null;
function v3(): ReturnType<typeof createNoRepeatPlanner> {
  if (v3Planner) return v3Planner;
  const lastUsed = new Map<string, string>();
  for (let d = LAUNCH_DATE; d < SCHEDULE_V3_FROM; d = addDaysIso(d, 1)) {
    for (const c of [...preV3Daily(d, 'all'), ...preV3Daily(d, 'gta6')]) {
      lastUsed.set(DAILY_IDENTITY.canonical(c.id), d);
    }
  }
  v3Planner = createNoRepeatPlanner({
    vi: VI_CATEGORIES,
    series: SERIES_CATEGORIES,
    canonical: (id) => DAILY_IDENTITY.canonical(id),
    lastUsed,
    from: SCHEDULE_V3_FROM,
  });
  return v3Planner;
}

function v3Day(date: string): NoRepeatDay {
  return v3().plan(date).at(-1)!;
}

/** The launch/v2 schedule exactly as it was before v3 (dates before SCHEDULE_V3_FROM only). */
function preV3Daily(date: string, track: DailyTrack): Category[] {
  const dayOffset = Math.max(0, daysBetween(LAUNCH_DATE, date));
  if (track === 'gta6') return date >= SCHEDULE_V2_FROM ? v2Plan(date).vi : getViDailyCategories(dayOffset);
  return date >= SCHEDULE_V2_FROM ? v2Plan(date).all : legacyDailyCategories(dayOffset);
}

/** Canonical key of a bundled category for repeat purposes (see src/game/catalogIdentity.ts). */
export function dailyCanonical(id: string): string {
  return DAILY_IDENTITY.canonical(id);
}

/**
 * HARD daily reservation: categories Infinite must NOT deal on `utcToday` (canonical keys), so a
 * category is never met in Infinite before its first daily run, nor while any time zone (local dates
 * span utcToday-1 .. utcToday+1) can still be playing that first run. Covers every daily-bank
 * category whose first daily date is missing (not scheduled yet, incl. future `addedOn` imports) or
 * later than utcToday-2. A category is released to Infinite once its first run is utcToday-2 or
 * earlier. Disclosed replays of already-released categories are NOT reserved; the Infinite dealer
 * only deals those last (soft `avoid`), so an exhausted daily bank cannot starve Infinite.
 */
export function dailyReservedCanonicals(utcToday: string): Set<string> {
  const firstUse = new Map<string, string>();
  const note = (cats: readonly Category[], date: string) => {
    for (const c of cats) {
      const key = DAILY_IDENTITY.canonical(c.id);
      if (!firstUse.has(key)) firstUse.set(key, date);
    }
  };
  const horizon = addDaysIso(utcToday, 1);
  for (let d = LAUNCH_DATE; d < SCHEDULE_V3_FROM && d <= horizon; d = addDaysIso(d, 1)) {
    note(preV3Daily(d, 'all'), d);
    note(preV3Daily(d, 'gta6'), d);
  }
  for (const day of v3().plan(horizon)) note([...day.all, ...day.vi], day.date);

  const releaseBy = addDaysIso(utcToday, -2);
  const reserved = new Set<string>();
  for (const c of ALL_CATEGORIES) {
    const key = DAILY_IDENTITY.canonical(c.id);
    const first = firstUse.get(key);
    if (!first || first > releaseBy) reserved.add(key);
  }
  return reserved;
}

const reservedIdsCache = new Map<string, Set<string>>();
/** `dailyReservedCanonicals` expanded to every bundled row id in those classes (memoized per day). */
export function dailyReservedIds(utcToday: string): Set<string> {
  const hit = reservedIdsCache.get(utcToday);
  if (hit) return hit;
  const keys = dailyReservedCanonicals(utcToday);
  const ids = new Set(BUNDLED_IDENTITY_ORDER.filter((c) => keys.has(DAILY_IDENTITY.canonical(c.id))).map((c) => c.id));
  if (reservedIdsCache.size > 8) reservedIdsCache.clear();
  reservedIdsCache.set(utcToday, ids);
  return ids;
}

export function buildDailyEdition(dateStr: string): Edition {
  const effectiveDate = dateStr < LAUNCH_DATE ? LAUNCH_DATE : dateStr;
  const dayOffset = Math.max(0, daysBetween(LAUNCH_DATE, effectiveDate));
  if (effectiveDate >= SCHEDULE_V3_FROM) {
    const day = v3Day(effectiveDate);
    const number = dayOffset + 1;
    const replays = day.all.filter((c) => day.replays.includes(c.id)).map((c) => c.id);
    return {
      id: `daily-${effectiveDate}`,
      title: `Dispatch #${String(number).padStart(3, '0')}`,
      number,
      activeFrom: effectiveDate,
      frozenAt: LAUNCH_DATE,
      categories: day.all,
      ...(replays.length ? { replays } : {}),
    };
  }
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
  const v3Today = effectiveDate >= SCHEDULE_V3_FROM ? v3Day(effectiveDate) : null;
  const categories = v3Today
    ? v3Today.vi
    : effectiveDate >= SCHEDULE_V2_FROM
      ? v2Plan(effectiveDate).vi
      : getViDailyCategories(dayOffset);
  const number = dayOffset + 1;
  const title =
    number === 1 ? 'Leonida #001' : `Leonida #${String(number).padStart(3, '0')}`;
  const replays = v3Today ? v3Today.vi.filter((c) => v3Today.replays.includes(c.id)).map((c) => c.id) : [];

  return {
    id: `vi-daily-${effectiveDate}`,
    title,
    number,
    activeFrom: effectiveDate,
    frozenAt: LAUNCH_DATE,
    categories,
    ...(replays.length ? { replays } : {}),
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
