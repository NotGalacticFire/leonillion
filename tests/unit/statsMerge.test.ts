import { describe, expect, it } from 'vitest';
import { buildDailyEdition, buildViDailyEdition } from '../../src/data/editions/index.ts';
import { scoreSheet } from '../../src/game/scoring.ts';
import {
  emptyDailyStats,
  mergeDailyStats,
  mergeInfiniteStats,
  sanitizeDailyStats,
  sanitizeInfiniteStats,
} from '../../src/game/statsMerge.ts';
import type { PlayerStats } from '../../src/types.ts';

function sheetFor(date: string, vi = false): { id: string; answers: string[] } {
  const ed = vi ? buildViDailyEdition(date) : buildDailyEdition(date);
  return { id: ed.id, answers: ed.categories.map((c) => c.answers[0].id) };
}

function statsFrom(sheets: { id: string; answers: string[] }[], extra: Partial<PlayerStats> = {}): PlayerStats {
  const completed: PlayerStats['completed'] = {};
  for (const s of sheets) completed[s.id] = s.answers;
  return sanitizeDailyStats({ ...emptyDailyStats(), played: sheets.length, ...extra, completed });
}

describe('stats merge', () => {
  it('unions completed dispatches from two devices and recomputes streaks', () => {
    const d1 = sheetFor('2026-12-01');
    const d2 = sheetFor('2026-12-02');
    const d3 = sheetFor('2026-12-03', true);
    const phone = statsFrom([d1, d3], { lastCompletedDate: '2026-12-03', streak: 1 });
    const laptop = statsFrom([d2], { lastCompletedDate: '2026-12-02', streak: 1 });

    const merged = mergeDailyStats(phone, laptop);
    expect(Object.keys(merged.completed).sort()).toEqual([d1.id, d2.id, d3.id].sort());
    expect(merged.played).toBe(3);
    expect(merged.streak).toBe(3);
    expect(merged.maxStreak).toBe(3);
    expect(merged.lastCompletedDate).toBe('2026-12-03');

    const expectedStars = [d1, d2, d3].reduce((n, s) => {
      const ed = s.id.startsWith('vi-') ? buildViDailyEdition(s.id.slice(9)) : buildDailyEdition(s.id.slice(6));
      return n + scoreSheet(ed, s.answers).stars;
    }, 0);
    expect(merged.totalStars).toBe(expectedStars);
  });

  it('is commutative and idempotent', () => {
    const a = statsFrom([sheetFor('2026-12-01')], { lastCompletedDate: '2026-12-01', streak: 1 });
    const b = statsFrom([sheetFor('2026-12-05')], { lastCompletedDate: '2026-12-05', streak: 1 });
    expect(mergeDailyStats(a, b)).toEqual(mergeDailyStats(b, a));
    const ab = mergeDailyStats(a, b);
    expect(mergeDailyStats(ab, ab)).toEqual(ab);
  });

  it('never lowers counters that a device with trimmed history already reached', () => {
    const old = sanitizeDailyStats({ ...emptyDailyStats(), played: 40, maxStreak: 12, bestScore: 420, totalStars: 55 });
    const merged = mergeDailyStats(old, statsFrom([sheetFor('2026-12-01')]));
    expect(merged.played).toBe(40);
    expect(merged.maxStreak).toBe(12);
    expect(merged.bestScore).toBe(420);
    expect(merged.totalStars).toBeGreaterThanOrEqual(55);
  });

  it('sanitizes untrusted input: drops unknown editions, junk values and oversize data', () => {
    const s = sanitizeDailyStats({
      played: -5,
      bestScore: 'lots',
      completed: { 'daily-2026-12-01': ['x'], 'made-up-edition': ['y'], 'daily-2026-13-45': [] },
      lastCompletedDate: 'yesterday',
    });
    expect(s.played).toBe(0);
    expect(s.bestScore).toBe(0);
    expect(Object.keys(s.completed)).toEqual(['daily-2026-12-01']);
    expect(s.lastCompletedDate).toBeNull();
    expect(sanitizeInfiniteStats({ bestSetScore: 1e20, setsPlayed: NaN, totalPoints: -3 })).toEqual({
      bestSetScore: 500,
      bestSetStars: 0,
      setsPlayed: 0,
      totalPoints: 0,
      totalStars: 0,
    });
  });

  it('infinite stats keep the best of each device', () => {
    expect(
      mergeInfiniteStats(
        { bestSetScore: 300, bestSetStars: 2, setsPlayed: 10, totalPoints: 2400, totalStars: 9 },
        { bestSetScore: 450, bestSetStars: 1, setsPlayed: 3, totalPoints: 900, totalStars: 12 }
      )
    ).toEqual({ bestSetScore: 450, bestSetStars: 2, setsPlayed: 10, totalPoints: 2400, totalStars: 12 });
  });
});
