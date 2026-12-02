/**
 * Merging rules for cloud-synced stats. Shared by the browser and the Worker so a
 * player's stats from several devices combine the same way everywhere.
 *
 * Merges are commutative and idempotent: merge(a, b) == merge(b, a) and
 * merge(a, a) == a, so syncing repeatedly or in any order is always safe.
 */
import type { InfiniteBestStats, PlayerStats } from '../types.ts';
import { daysBetween, getEdition } from '../data/editions/index.ts';
import { scoreSheet } from './scoring.ts';

const MAX_COMPLETED_EDITIONS = 2000;
const MAX_ANSWERS_PER_EDITION = 10;
const MAX_ID_LEN = 80;

export interface SyncedStats {
  daily: PlayerStats;
  infinite: InfiniteBestStats;
}

function nonNegInt(v: unknown, cap = 1_000_000_000): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 0;
  return Math.min(cap, Math.max(0, n));
}

export function emptyDailyStats(): PlayerStats {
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

export function emptyInfiniteStats(): InfiniteBestStats {
  return { bestSetScore: 0, bestSetStars: 0, setsPlayed: 0, totalPoints: 0, totalStars: 0 };
}

/** Coerce untrusted JSON (from the network or storage) into valid daily stats. */
export function sanitizeDailyStats(raw: unknown): PlayerStats {
  if (!raw || typeof raw !== 'object') return emptyDailyStats();
  const r = raw as Record<string, unknown>;
  const completed: Record<string, (string | null)[]> = {};
  if (r.completed && typeof r.completed === 'object' && !Array.isArray(r.completed)) {
    let count = 0;
    for (const [id, answers] of Object.entries(r.completed as Record<string, unknown>)) {
      if (count >= MAX_COMPLETED_EDITIONS) break;
      if (id.length > MAX_ID_LEN || !Array.isArray(answers)) continue;
      // Only keep editions that actually exist, so junk can't pad stats.
      if (!getEdition(id)) continue;
      completed[id] = answers
        .slice(0, MAX_ANSWERS_PER_EDITION)
        .map((a) => (typeof a === 'string' && a.length <= MAX_ID_LEN ? a : null));
      count++;
    }
  }
  const last = typeof r.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.lastCompletedDate)
    ? r.lastCompletedDate
    : null;
  return {
    played: nonNegInt(r.played),
    streak: nonNegInt(r.streak),
    maxStreak: nonNegInt(r.maxStreak),
    bestScore: nonNegInt(r.bestScore),
    totalStars: nonNegInt(r.totalStars),
    lastCompletedDate: last,
    completed,
  };
}

export function sanitizeInfiniteStats(raw: unknown): InfiniteBestStats {
  if (!raw || typeof raw !== 'object') return emptyInfiniteStats();
  const r = raw as Record<string, unknown>;
  return {
    bestSetScore: nonNegInt(r.bestSetScore, 500),
    bestSetStars: nonNegInt(r.bestSetStars, 5),
    setsPlayed: nonNegInt(r.setsPlayed),
    totalPoints: nonNegInt(r.totalPoints),
    totalStars: nonNegInt(r.totalStars),
  };
}

/** Streak ending at the latest completed date, plus the longest streak ever. */
function streaksFromDates(dates: string[]): { current: number; longest: number; last: string | null } {
  const sorted = [...new Set(dates)].sort();
  if (sorted.length === 0) return { current: 0, longest: 0, last: null };
  let run = 1;
  let longest = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = daysBetween(sorted[i - 1], sorted[i]) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  return { current: run, longest, last: sorted[sorted.length - 1] };
}

export function mergeDailyStats(a: PlayerStats, b: PlayerStats): PlayerStats {
  const completed: Record<string, (string | null)[]> = {};
  for (const id of new Set([...Object.keys(a.completed), ...Object.keys(b.completed)].sort())) {
    // Prefer whichever device stored the sheet first; both are the same player's answers.
    completed[id] = a.completed[id] ?? b.completed[id];
  }

  let recomputedStars = 0;
  let recomputedBest = 0;
  const dates: string[] = [];
  for (const [id, answers] of Object.entries(completed)) {
    const edition = getEdition(id);
    if (!edition) continue;
    const scored = scoreSheet(edition, answers);
    recomputedStars += scored.stars;
    recomputedBest = Math.max(recomputedBest, scored.total);
    if (edition.activeFrom) dates.push(edition.activeFrom);
  }
  const streaks = streaksFromDates(dates);

  // Older devices may have trimmed history (cookie limits), so never let a merge
  // lower a counter that either side already reached.
  const lastCandidates = [a.lastCompletedDate, b.lastCompletedDate, streaks.last].filter(
    (d): d is string => typeof d === 'string'
  );
  const lastCompletedDate = lastCandidates.length ? lastCandidates.sort().at(-1)! : null;
  const streakSide =
    lastCompletedDate === streaks.last
      ? streaks.current
      : lastCompletedDate === a.lastCompletedDate
        ? a.streak
        : b.streak;

  return {
    played: Math.max(a.played, b.played, Object.keys(completed).length),
    streak: Math.max(
      streakSide,
      a.lastCompletedDate === lastCompletedDate ? a.streak : 0,
      b.lastCompletedDate === lastCompletedDate ? b.streak : 0
    ),
    maxStreak: Math.max(a.maxStreak, b.maxStreak, streaks.longest),
    bestScore: Math.max(a.bestScore, b.bestScore, recomputedBest),
    totalStars: Math.max(a.totalStars, b.totalStars, recomputedStars),
    lastCompletedDate,
    completed,
  };
}

export function mergeInfiniteStats(a: InfiniteBestStats, b: InfiniteBestStats): InfiniteBestStats {
  // Lifetime totals can't be summed across devices without double-counting the
  // sets both already reported, so take the larger of each (same rule as daily).
  return {
    bestSetScore: Math.max(a.bestSetScore, b.bestSetScore),
    bestSetStars: Math.max(a.bestSetStars, b.bestSetStars),
    setsPlayed: Math.max(a.setsPlayed, b.setsPlayed),
    totalPoints: Math.max(a.totalPoints, b.totalPoints),
    totalStars: Math.max(a.totalStars, b.totalStars),
  };
}

export function mergeSyncedStats(a: SyncedStats, b: SyncedStats): SyncedStats {
  return {
    daily: mergeDailyStats(a.daily, b.daily),
    infinite: mergeInfiniteStats(a.infinite, b.infinite),
  };
}
