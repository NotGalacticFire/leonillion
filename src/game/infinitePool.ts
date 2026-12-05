import type { CategoryEra, InfiniteFilter } from '../types.ts';

export const SET_SIZE = 5;

export interface PoolEntry {
  id: string;
  era: CategoryEra;
  /**
   * Canonical identity (src/game/catalogIdentity.ts). Rows sharing it are ONE category for repeat
   * purposes: at most one is dealt per set, and seeing any of them counts as seeing all of them.
   * Defaults to `id`.
   */
  canonical?: string;
}

export interface PickResult {
  ids: string[];
  /**
   * True when fresh eligible inventory cannot fill a set. Lifetime seen history
   * must be retained, including across filter changes and inventory additions.
   */
  reshuffled: boolean;
  /** How many of `ids` were unseen (all of them unless `reshuffled`). */
  freshCount?: number;
}

export function poolForFilter<T extends PoolEntry>(pool: readonly T[], filter: InfiniteFilter): T[] {
  return filter === 'gta6' ? pool.filter((c) => c.era === 'gta6') : [...pool];
}

/** Drop HARD-reserved categories (e.g. upcoming first daily runs) before dealing. */
export function withoutReserved<T extends PoolEntry>(pool: readonly T[], reserved: ReadonlySet<string>): T[] {
  if (!reserved.size) return [...pool];
  return pool.filter((c) => !reserved.has(c.id) && !reserved.has(c.canonical ?? c.id));
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const keyOf = (c: PoolEntry): string => c.canonical ?? c.id;

/**
 * Deal the next set: categories this player hasn't seen first. When fewer than a full
 * set remain unseen, use them up and top the set up from the oldest-seen rest, and
 * report finite-pool exhaustion without clearing history. `seenOrder` is oldest-first
 * and may hold raw ids and/or canonical keys (callers expand history through identity).
 *
 * `avoid` is a SOFT preference (recent daily dispatches are dealt last). Hard exclusions such as
 * daily reservations must be removed from `pool` first (see `withoutReserved`).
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
  // One row per canonical category (duplicate rows and renamed duplicates collapse).
  // The first row in pool order represents its canonical category (bundled rows come first).
  const unique: PoolEntry[] = [];
  const keys = new Set<string>();
  for (const c of poolForFilter(pool, filter)) {
    if (keys.has(keyOf(c))) continue;
    keys.add(keyOf(c));
    unique.push(c);
  }
  if (unique.length === 0) return { ids: [], reshuffled: false, freshCount: 0 };

  const seen = new Set(seenOrder);
  const isSeen = (c: PoolEntry) => seen.has(c.id) || seen.has(keyOf(c));
  const isAvoided = (c: PoolEntry) => avoid.has(c.id) || avoid.has(keyOf(c));
  const unseen = unique.filter((c) => !isSeen(c));

  if (unseen.length >= size) {
    // Fresh categories first, then ones recently in the daily.
    const preferred = shuffle(unseen.filter((c) => !isAvoided(c)), rng);
    const later = shuffle(unseen.filter((c) => isAvoided(c)), rng);
    return { ids: [...preferred, ...later].slice(0, size).map((c) => c.id), reshuffled: false, freshCount: size };
  }

  // Not enough fresh categories: take every unseen one, then the ones seen longest ago.
  const picked = shuffle(unseen, rng).map((c) => c.id);
  const freshCount = picked.length;
  const pickedKeys = new Set(unseen.map(keyOf));
  // Map history entries (raw ids or canonical keys) onto this pool's canonical rows, oldest first.
  const rowFor = new Map<string, PoolEntry>();
  for (const c of unique) {
    rowFor.set(c.id, c);
    rowFor.set(keyOf(c), c);
  }
  const oldestFirst: string[] = [];
  const ordered = new Set<string>();
  for (const id of seenOrder) {
    const row = rowFor.get(id);
    if (!row || pickedKeys.has(keyOf(row)) || ordered.has(keyOf(row))) continue;
    ordered.add(keyOf(row));
    oldestFirst.push(row.id);
  }
  // Avoid repeating the most recently played categories when there's room.
  const recentCutoff = Math.max(0, oldestFirst.length - size);
  const topUp = shuffle(oldestFirst.slice(0, Math.max(recentCutoff, size - picked.length)), rng);
  for (const id of topUp) {
    if (picked.length >= size) break;
    picked.push(id);
  }
  return { ids: picked.slice(0, size), reshuffled: true, freshCount };
}
