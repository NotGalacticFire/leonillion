import type { CategoryEra, InfiniteFilter } from '../types.ts';

export const SET_SIZE = 5;

export interface PoolEntry {
  id: string;
  era: CategoryEra;
}

export interface PickResult {
  ids: string[];
  /**
   * True when the player had already seen (almost) everything in this pool, so the
   * pool started over. The caller should forget the previously seen ids for it.
   */
  reshuffled: boolean;
}

export function poolForFilter<T extends PoolEntry>(pool: readonly T[], filter: InfiniteFilter): T[] {
  return filter === 'gta6' ? pool.filter((c) => c.era === 'gta6') : [...pool];
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deal the next set: categories this player hasn't seen first. When fewer than a full
 * set remain unseen, use them up and top the set up from the oldest-seen rest, and
 * report a reshuffle so the seen list restarts. `seenOrder` is oldest-first.
 */
export function pickSet(
  pool: readonly PoolEntry[],
  seenOrder: readonly string[],
  filter: InfiniteFilter,
  rng: () => number = Math.random,
  size = SET_SIZE,
  /** Categories to deal last (e.g. in this week's daily dispatches). */
  avoid: ReadonlySet<string> = new Set()
): PickResult {
  const candidates = poolForFilter(pool, filter);
  if (candidates.length === 0) return { ids: [], reshuffled: false };

  const seen = new Set(seenOrder);
  const unseen = candidates.filter((c) => !seen.has(c.id));

  if (unseen.length >= size) {
    // Fresh categories first, then ones recently in the daily.
    const preferred = shuffle(unseen.filter((c) => !avoid.has(c.id)), rng);
    const later = shuffle(unseen.filter((c) => avoid.has(c.id)), rng);
    return { ids: [...preferred, ...later].slice(0, size).map((c) => c.id), reshuffled: false };
  }

  // Not enough fresh categories: take every unseen one, then the ones seen longest ago.
  const picked = shuffle(unseen, rng).map((c) => c.id);
  const candidateIds = new Set(candidates.map((c) => c.id));
  const oldestFirst = seenOrder.filter((id) => candidateIds.has(id) && !picked.includes(id));
  // Avoid repeating the most recently played categories when there's room.
  const recentCutoff = Math.max(0, oldestFirst.length - size);
  const topUp = shuffle(oldestFirst.slice(0, Math.max(recentCutoff, size - picked.length)), rng);
  for (const id of topUp) {
    if (picked.length >= size) break;
    picked.push(id);
  }
  return { ids: picked.slice(0, size), reshuffled: true };
}
