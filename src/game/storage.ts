import type {
  Edition,
  IncomingChallenge,
  InfiniteBestStats,
  InfiniteFilter,
  InfiniteSet,
  PlayerStats,
  Prefs,
  RoundOutcome,
  RoundResult,
  RunPhase,
  RunState,
} from '../types.ts';
import { daysBetween } from '../data/editions/index.ts';
import { scoreSheet } from './scoring.ts';
import { sanitizeInfiniteStats } from './statsMerge.ts';

const RUN_PREFIX = 'leonillion:v2:run:';
const STATS_KEY = 'leonillion:v2:stats';
const CHALLENGES_KEY = 'leonillion:v2:challenges';
const PREFS_KEY = 'leonillion:v2:prefs';
const INFINITE_STATS_KEY = 'leonillion:v3:inf_stats';
const INFINITE_SESSION_KEY = 'leonillion:v3:inf_session';
const INFINITE_FILTER_KEY = 'leonillion:v3:inf_filter';
const MAX_CHALLENGES = 20;

const COOKIE_PREFS = 'leonillion_prefs';
const COOKIE_RUN = 'leonillion_run';
const COOKIE_STATS = 'leonillion_stats';
const COOKIE_INF_STATS = 'leonillion_inf_stats3';
const ONE_YEAR_SEC = 31_536_000;
const SEVEN_DAYS_SEC = 604_800;
const MAX_COOKIE_EDITIONS = 15;

const memoryStore = new Map<string, string>();

let statsChangedListener: (() => void) | null = null;

/** Called whenever career stats change, so signed-in players can sync to their account. */
export function setStatsChangedListener(fn: (() => void) | null): void {
  statsChangedListener = fn;
}

function notifyStatsChanged(): void {
  statsChangedListener?.();
}

/**
 * Older builds unlocked Infinite Mode with a passcode stored in the browser.
 * Purchases now live on the account server, so drop that legacy state.
 */
export function clearLegacyInfinitePass(): void {
  removeLocal('leonillion:v2:infinite');
  removeLocal('leonillion:v2:inf_run');
  removeLocal('leonillion:v2:inf_stats');
  writeCookie('leonillion_infinite', '', 0);
  writeCookie('leonillion_inf_stats', '', 0);
}

function readCookie(name: string): string | null {
  try {
    if (typeof document === 'undefined' || typeof document.cookie !== 'string') return null;
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (const raw of parts) {
      const part = raw.trim();
      if (part.startsWith(prefix)) {
        return decodeURIComponent(part.slice(prefix.length));
      }
    }
  } catch {
    // Ignore cookie read errors in restricted contexts.
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSec: number): void {
  try {
    if (typeof document === 'undefined') return;
    const encoded = encodeURIComponent(value);
    document.cookie = `${name}=${encoded}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
  } catch {
    // Ignore cookie write errors in restricted contexts.
  }
}

function readLocal(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) return stored;
    }
  } catch {
    // Fall back when localStorage is unavailable or blocked.
  }
  return null;
}

function writeLocal(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Keep in-memory copy when localStorage throws (quota / private mode).
  }
}

function removeLocal(key: string): void {
  memoryStore.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

interface CompactRun {
  v: 1;
  e: string;
  p: RunPhase;
  r: number;
  d: number | null;
  f: number;
  g: string;
  rs: [string, string | null, number, 0 | 1, number][];
}

function encodeOutcome(o: RoundOutcome): string {
  return o === 'correct' ? 'c' : o === 'skip' ? 's' : 't';
}

function decodeOutcome(code: string): RoundOutcome {
  return code === 'c' ? 'correct' : code === 's' ? 'skip' : 'timeout';
}

function packRunForCookie(state: RunState): string {
  const compact: CompactRun = {
    v: 1,
    e: state.editionId,
    p: state.phase,
    r: state.roundIndex,
    d: state.deadline,
    f: state.frozenRemainingMs,
    g: state.lastGuess.slice(0, 60),
    rs: state.rounds.map((rd) => [
      encodeOutcome(rd.outcome),
      rd.answerId,
      rd.points,
      rd.star,
      rd.remainingMs,
    ]),
  };
  return JSON.stringify(compact);
}

function unpackRunFromCookie(raw: string): RunState | null {
  try {
    const c = JSON.parse(raw) as Partial<CompactRun>;
    if (
      c &&
      c.v === 1 &&
      typeof c.e === 'string' &&
      typeof c.p === 'string' &&
      typeof c.r === 'number' &&
      Array.isArray(c.rs)
    ) {
      const rounds: RoundResult[] = c.rs.map((tuple) => ({
        outcome: decodeOutcome(String(tuple[0])),
        answerId: typeof tuple[1] === 'string' ? tuple[1] : null,
        points: Number(tuple[2]) || 0,
        star: tuple[3] === 1 ? 1 : 0,
        remainingMs: Number(tuple[4]) || 0,
      }));
      return {
        v: 1,
        editionId: c.e,
        phase: c.p as RunPhase,
        roundIndex: c.r,
        deadline: typeof c.d === 'number' ? c.d : null,
        frozenRemainingMs: typeof c.f === 'number' ? c.f : 0,
        lastGuess: typeof c.g === 'string' ? c.g : '',
        rounds,
      };
    }
  } catch {
    // Ignore malformed cookie.
  }
  return null;
}

function parseRunJson(raw: string, editionId: string): RunState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (
      parsed &&
      parsed.v === 1 &&
      parsed.editionId === editionId &&
      typeof parsed.phase === 'string' &&
      typeof parsed.roundIndex === 'number' &&
      Array.isArray(parsed.rounds)
    ) {
      return {
        v: 1,
        editionId,
        phase: parsed.phase as RunPhase,
        roundIndex: parsed.roundIndex,
        deadline: typeof parsed.deadline === 'number' ? parsed.deadline : null,
        frozenRemainingMs:
          typeof parsed.frozenRemainingMs === 'number' ? parsed.frozenRemainingMs : 0,
        lastGuess: typeof parsed.lastGuess === 'string' ? parsed.lastGuess : '',
        rounds: parsed.rounds,
      };
    }
  } catch {
    // Corrupt state; ignore.
  }
  return null;
}

export function createEmptyStats(): PlayerStats {
  return {
    played: 0,
    streak: 0,
    maxStreak: 0,
    bestScore: 0,
    totalStars: 0,
    lastCompletedDate: null,
    completed: {},
  };
}

interface CompactStats {
  p: number;
  s: number;
  m: number;
  b: number;
  t: number;
  l: string | null;
  c: Record<string, (string | null)[]>;
}

function packStatsForCookie(stats: PlayerStats): string {
  const keys = Object.keys(stats.completed);
  const recentKeys = keys.slice(-MAX_COOKIE_EDITIONS);
  const build = (subset: string[]): string => {
    const trimmed: Record<string, (string | null)[]> = {};
    for (const k of subset) trimmed[k] = stats.completed[k];
    const compact: CompactStats = {
      p: stats.played,
      s: stats.streak,
      m: stats.maxStreak,
      b: stats.bestScore,
      t: stats.totalStars,
      l: stats.lastCompletedDate,
      c: trimmed,
    };
    return JSON.stringify(compact);
  };

  let subset = [...recentKeys];
  let json = build(subset);
  while (encodeURIComponent(json).length > 3400 && subset.length > 1) {
    subset.shift();
    json = build(subset);
  }
  return json;
}

function unpackStatsFromCookie(raw: string): PlayerStats | null {
  try {
    const c = JSON.parse(raw) as Partial<CompactStats>;
    if (!c || typeof c.p !== 'number') return null;
    return {
      played: c.p,
      streak: typeof c.s === 'number' ? c.s : 0,
      maxStreak: typeof c.m === 'number' ? c.m : 0,
      bestScore: typeof c.b === 'number' ? c.b : 0,
      totalStars: typeof c.t === 'number' ? c.t : 0,
      lastCompletedDate: typeof c.l === 'string' ? c.l : null,
      completed: c.c && typeof c.c === 'object' ? c.c : {},
    };
  } catch {
    return null;
  }
}

export function loadStats(): PlayerStats {
  const localRaw = readLocal(STATS_KEY);
  if (localRaw) {
    try {
      const parsed = JSON.parse(localRaw) as Partial<PlayerStats>;
      if (parsed && typeof parsed.played === 'number' && parsed.completed) {
        return {
          played: parsed.played,
          streak: parsed.streak ?? 0,
          maxStreak: parsed.maxStreak ?? 0,
          bestScore: parsed.bestScore ?? 0,
          totalStars: parsed.totalStars ?? 0,
          lastCompletedDate: parsed.lastCompletedDate ?? null,
          completed: parsed.completed,
        };
      }
    } catch {
      // Fall through to cookie.
    }
  }

  const cookieRaw = readCookie(COOKIE_STATS);
  if (cookieRaw) {
    const unpacked = unpackStatsFromCookie(cookieRaw);
    if (unpacked) return unpacked;
  }

  const memRaw = memoryStore.get(STATS_KEY);
  if (memRaw) {
    try {
      const parsed = JSON.parse(memRaw) as PlayerStats;
      if (parsed && typeof parsed.played === 'number') return parsed;
    } catch {
      // ignore
    }
  }

  return createEmptyStats();
}

export function saveStats(stats: PlayerStats): void {
  writeLocal(STATS_KEY, JSON.stringify(stats));
  writeCookie(COOKIE_STATS, packStatsForCookie(stats), ONE_YEAR_SEC);
}

/**
 * Idempotently record a completed edition into career stats & cookie history.
 */
export function recordCompletedEdition(edition: Edition, state: RunState): PlayerStats {
  const stats = loadStats();
  if (state.phase !== 'done') return stats;
  if (stats.completed[edition.id]) return stats;

  const answerIds = edition.categories.map((_, i) => state.rounds[i]?.answerId ?? null);
  const scored = scoreSheet(edition, answerIds);

  let nextStreak = stats.streak;
  let nextLastDate = stats.lastCompletedDate;

  if (edition.activeFrom) {
    if (!stats.lastCompletedDate) {
      nextStreak = 1;
      nextLastDate = edition.activeFrom;
    } else if (edition.activeFrom > stats.lastCompletedDate) {
      const gap = daysBetween(stats.lastCompletedDate, edition.activeFrom);
      nextStreak = gap === 1 ? stats.streak + 1 : 1;
      nextLastDate = edition.activeFrom;
    }
  } else if (stats.played === 0) {
    nextStreak = 1;
  }

  const next: PlayerStats = {
    played: stats.played + 1,
    streak: nextStreak,
    maxStreak: Math.max(stats.maxStreak, nextStreak),
    bestScore: Math.max(stats.bestScore, scored.total),
    totalStars: stats.totalStars + scored.stars,
    lastCompletedDate: nextLastDate,
    completed: {
      ...stats.completed,
      [edition.id]: answerIds,
    },
  };

  saveStats(next);
  notifyStatsChanged();
  return next;
}

export function loadRun(editionId: string, editionForReconstruct?: Edition): RunState | null {
  const localRaw = readLocal(`${RUN_PREFIX}${editionId}`);
  if (localRaw) {
    const parsed = parseRunJson(localRaw, editionId);
    if (parsed) return parsed;
  }

  const cookieRaw = readCookie(COOKIE_RUN);
  if (cookieRaw) {
    const unpacked = unpackRunFromCookie(cookieRaw);
    if (unpacked && unpacked.editionId === editionId) {
      return unpacked;
    }
  }

  if (editionForReconstruct && editionForReconstruct.id === editionId) {
    const stats = loadStats();
    const savedAnswers = stats.completed[editionId];
    if (
      Array.isArray(savedAnswers) &&
      savedAnswers.length === editionForReconstruct.categories.length
    ) {
      const scored = scoreSheet(editionForReconstruct, savedAnswers);
      const rounds: RoundResult[] = scored.rows.map((row) => ({
        outcome: row.answer ? 'correct' : 'skip',
        answerId: row.answer ? row.answer.id : null,
        points: row.points,
        star: row.star,
        remainingMs: 0,
      }));
      return {
        v: 1,
        editionId,
        phase: 'done',
        roundIndex: editionForReconstruct.categories.length - 1,
        deadline: null,
        frozenRemainingMs: 0,
        lastGuess: '',
        rounds,
      };
    }
  }

  const memRaw = memoryStore.get(`${RUN_PREFIX}${editionId}`);
  if (memRaw) {
    const parsed = parseRunJson(memRaw, editionId);
    if (parsed) return parsed;
  }

  return null;
}

export function saveRun(state: RunState): void {
  writeLocal(`${RUN_PREFIX}${state.editionId}`, JSON.stringify(state));
  writeCookie(COOKIE_RUN, packRunForCookie(state), SEVEN_DAYS_SEC);
}

export function loadChallenges(): IncomingChallenge[] {
  const raw = readLocal(CHALLENGES_KEY) ?? memoryStore.get(CHALLENGES_KEY) ?? null;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is IncomingChallenge =>
          item &&
          typeof item.code === 'string' &&
          typeof item.editionId === 'string' &&
          Array.isArray(item.answers) &&
          typeof item.openedAt === 'number'
      );
    }
  } catch {
    // Ignore corrupt challenges list.
  }
  return [];
}

export function recordChallenge(challenge: IncomingChallenge): void {
  const list = loadChallenges().filter((c) => c.code !== challenge.code);
  list.unshift(challenge);
  if (list.length > MAX_CHALLENGES) {
    list.length = MAX_CHALLENGES;
  }
  writeLocal(CHALLENGES_KEY, JSON.stringify(list));
}

export function loadPrefs(): Prefs {
  const localRaw = readLocal(PREFS_KEY);
  if (localRaw) {
    try {
      const parsed = JSON.parse(localRaw) as Partial<Prefs>;
      return { muted: Boolean(parsed?.muted) };
    } catch {
      // Fall through to cookie.
    }
  }

  const cookieRaw = readCookie(COOKIE_PREFS);
  if (cookieRaw === '1' || cookieRaw === '0') {
    return { muted: cookieRaw === '1' };
  }

  const memRaw = memoryStore.get(PREFS_KEY);
  if (memRaw) {
    try {
      const parsed = JSON.parse(memRaw) as Partial<Prefs>;
      return { muted: Boolean(parsed?.muted) };
    } catch {
      // ignore
    }
  }

  return { muted: false };
}

export function savePrefs(prefs: Prefs): void {
  const muted = Boolean(prefs.muted);
  writeLocal(PREFS_KEY, JSON.stringify({ muted }));
  writeCookie(COOKIE_PREFS, muted ? '1' : '0', ONE_YEAR_SEC);
}

/* ============================================================
   Infinite Mode: lifetime stats and the set currently being played.
   Whether Infinite is unlocked is decided by the account server, not stored here.
   ============================================================ */

export function loadInfiniteBestStats(): InfiniteBestStats {
  const raw =
    readLocal(INFINITE_STATS_KEY) ??
    readCookie(COOKIE_INF_STATS) ??
    memoryStore.get(INFINITE_STATS_KEY) ??
    null;
  if (!raw) return sanitizeInfiniteStats(null);
  try {
    return sanitizeInfiniteStats(JSON.parse(raw));
  } catch {
    return sanitizeInfiniteStats(null);
  }
}

export function saveInfiniteBestStats(stats: InfiniteBestStats): void {
  const json = JSON.stringify(stats);
  writeLocal(INFINITE_STATS_KEY, json);
  writeCookie(COOKIE_INF_STATS, json, ONE_YEAR_SEC);
}

/** Record one finished 5-prompt set. Call once per set. */
export function recordInfiniteSet(score: number, stars: number): InfiniteBestStats {
  const prev = loadInfiniteBestStats();
  const next: InfiniteBestStats = {
    bestSetScore: Math.max(prev.bestSetScore, score),
    bestSetStars: Math.max(prev.bestSetStars, stars),
    setsPlayed: prev.setsPlayed + 1,
    totalPoints: prev.totalPoints + score,
    totalStars: prev.totalStars + stars,
  };
  saveInfiniteBestStats(next);
  notifyStatsChanged();
  return next;
}

export interface InfiniteSession {
  v: 2;
  set: InfiniteSet;
  run: RunState;
  /** True once this set's result has been added to the lifetime stats. */
  recorded: boolean;
}

export function loadInfiniteSession(): InfiniteSession | null {
  const raw = readLocal(INFINITE_SESSION_KEY) ?? memoryStore.get(INFINITE_SESSION_KEY) ?? null;
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<InfiniteSession>;
    if (
      p &&
      p.v === 2 &&
      p.set &&
      Array.isArray(p.set.categories) &&
      p.set.categories.length === 5 &&
      p.run &&
      p.run.editionId === `inf-${p.set.id}`
    ) {
      return p as InfiniteSession;
    }
  } catch {
    // ignore corrupt session
  }
  return null;
}

export function saveInfiniteSession(session: InfiniteSession): void {
  writeLocal(INFINITE_SESSION_KEY, JSON.stringify(session));
}

export function clearInfiniteSession(): void {
  removeLocal(INFINITE_SESSION_KEY);
}

export function loadInfiniteFilter(): InfiniteFilter {
  const raw = readLocal(INFINITE_FILTER_KEY) ?? memoryStore.get(INFINITE_FILTER_KEY);
  return raw === 'all' ? 'all' : 'gta6';
}

export function saveInfiniteFilter(filter: InfiniteFilter): void {
  writeLocal(INFINITE_FILTER_KEY, filter);
}
