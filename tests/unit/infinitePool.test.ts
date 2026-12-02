import { describe, expect, it } from 'vitest';
import { pickSet, poolForFilter, type PoolEntry } from '../../src/game/infinitePool.ts';

const pool: PoolEntry[] = [
  ...Array.from({ length: 8 }, (_, i) => ({ id: `vi-${i}`, era: 'gta6' as const })),
  ...Array.from({ length: 12 }, (_, i) => ({ id: `s-${i}`, era: 'series' as const })),
];

function seededRng(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

describe('Infinite set dealing', () => {
  it('GTA VI filter only deals GTA VI categories; All deals from everything', () => {
    expect(poolForFilter(pool, 'gta6').every((c) => c.era === 'gta6')).toBe(true);
    expect(poolForFilter(pool, 'all')).toHaveLength(20);
    const { ids } = pickSet(pool, [], 'gta6', seededRng(1));
    expect(ids).toHaveLength(5);
    expect(ids.every((id) => id.startsWith('vi-'))).toBe(true);
  });

  it('never repeats a category until the whole pool has been played', () => {
    const seen: string[] = [];
    const rng = seededRng(7);
    for (let set = 0; set < 4; set++) {
      const { ids, reshuffled } = pickSet(pool, seen, 'all', rng);
      expect(reshuffled).toBe(false);
      expect(new Set(ids).size).toBe(5);
      for (const id of ids) expect(seen).not.toContain(id);
      seen.push(...ids);
    }
    expect(new Set(seen).size).toBe(20);
  });

  it('when the pool runs low it uses the leftovers, tops up with the oldest, and reports a reshuffle', () => {
    const vi = poolForFilter(pool, 'gta6').map((c) => c.id);
    const seen = vi.slice(0, 6); // vi-6 and vi-7 unseen
    const { ids, reshuffled } = pickSet(pool, seen, 'gta6', seededRng(3));
    expect(reshuffled).toBe(true);
    expect(ids).toHaveLength(5);
    expect(ids).toContain('vi-6');
    expect(ids).toContain('vi-7');
    expect(new Set(ids).size).toBe(5);
    // The most recently played categories are avoided when there's room.
    expect(ids).not.toContain('vi-5');
  });

  it('a fully played pool still deals a full set of distinct categories', () => {
    const all = pool.map((c) => c.id);
    const { ids, reshuffled } = pickSet(pool, all, 'all', seededRng(9));
    expect(reshuffled).toBe(true);
    expect(new Set(ids).size).toBe(5);
  });

  it('deals categories recently in the daily last', () => {
    const avoid = new Set(['s-0', 's-1', 's-2', 's-3', 's-4', 's-5', 's-6', 's-7', 's-8', 's-9', 's-10', 'vi-0', 'vi-1', 'vi-2']);
    const { ids } = pickSet(pool, [], 'all', seededRng(5), 5, avoid);
    expect(ids.every((id) => !avoid.has(id))).toBe(true);
  });
});
