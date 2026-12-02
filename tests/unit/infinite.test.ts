import { describe, expect, it } from 'vitest';
import { VI_CATEGORIES } from '../../src/data/categories/gta6.ts';
import { ALL_CATEGORIES } from '../../src/data/editions/index.ts';
import {
  advanceInfiniteRound,
  createInfiniteRun,
  endInfiniteRun,
  getCategoryById,
  getInfiniteRemainingMs,
  getPoolForFilter,
  reconcileInfiniteRunOnLoad,
  startInfiniteRound,
  submitInfiniteGuess,
} from '../../src/game/infinite.ts';
import { ROUND_MS } from '../../src/game/run.ts';
import { INFINITE_PRICE_CENTS, INFINITE_PRICE_LABEL } from '../../src/config/monetization.ts';
import type { InfiniteRunState } from '../../src/types.ts';

const T0 = 1_000_000;

function started(filter: 'gta6' | 'all' = 'gta6'): InfiniteRunState {
  return startInfiniteRound(createInfiniteRun(filter), T0);
}

function firstAnswerName(state: InfiniteRunState): string {
  return getCategoryById(state.categoryId).answers[0].name;
}

describe('Infinite mode pools', () => {
  it('GTA VI filter only draws GTA VI categories', () => {
    const pool = getPoolForFilter('gta6');
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((c) => c.era === 'gta6')).toBe(true);
    expect(pool).toEqual(VI_CATEGORIES);
  });

  it('All filter draws from the full series bank', () => {
    expect(getPoolForFilter('all')).toEqual(ALL_CATEGORIES);
  });

  it('deals every category in the pool before repeating, across many rounds', () => {
    for (const filter of ['gta6', 'all'] as const) {
      const poolIds = new Set(getPoolForFilter(filter).map((c) => c.id));
      let s = started(filter);
      const seen: string[] = [s.categoryId];
      for (let i = 1; i < poolIds.size; i++) {
        const res = submitInfiniteGuess(s, firstAnswerName(s), T0 + 10);
        expect(res.kind).toBe('correct');
        s = advanceInfiniteRound(res.state, T0 + 20);
        seen.push(s.categoryId);
      }
      expect(new Set(seen)).toEqual(poolIds);
      expect(seen.every((id) => poolIds.has(id))).toBe(true);
    }
  });
});

describe('Infinite mode run flow', () => {
  it('starts in ready phase with full timer', () => {
    const run = createInfiniteRun('gta6');
    expect(run.phase).toBe('ready');
    expect(getInfiniteRemainingMs(run)).toBe(ROUND_MS);
  });

  it('correct guess scores, extends streak, and records used answer', () => {
    const s = started();
    const res = submitInfiniteGuess(s, firstAnswerName(s), T0 + 1000);
    expect(res.kind).toBe('correct');
    expect(res.state.phase).toBe('reveal');
    expect(res.state.totalPoints).toBeGreaterThan(0);
    expect(res.state.currentStreak).toBe(1);
    expect(res.state.roundsCleared).toBe(1);
    expect(res.state.usedAnswerIds[s.categoryId]).toHaveLength(1);
  });

  it('wrong and empty guesses retry without ending the run', () => {
    const s = started();
    const wrong = submitInfiniteGuess(s, 'zzzz not a real answer', T0 + 10);
    expect(wrong.kind).toBe('retry');
    expect(wrong.state.phase).toBe('answering');
    const empty = submitInfiniteGuess(s, '   ', T0 + 10);
    expect(empty.kind).toBe('retry');
  });

  it('locks out an answer already used in the same category this run', () => {
    let s = started();
    const cat = s.categoryId;
    const name = firstAnswerName(s);
    s = submitInfiniteGuess(s, name, T0 + 10).state;
    // Force the same category to come back.
    s = { ...advanceInfiniteRound(s, T0 + 20), categoryId: cat };
    const res = submitInfiniteGuess(s, name, T0 + 30);
    expect(res.kind).toBe('retry');
    if (res.kind === 'retry') expect(res.feedback).toMatch(/Already played/);
  });

  it('guess after the deadline ends the run as a timeout', () => {
    const s = started();
    const res = submitInfiniteGuess(s, firstAnswerName(s), T0 + ROUND_MS + 1);
    expect(res.kind).toBe('ended');
    expect(res.state.phase).toBe('over');
    expect(res.state.lastRound?.outcome).toBe('timeout');
  });

  it('cash out keeps streak; miss resets it; ending twice is a no-op', () => {
    const s = submitInfiniteGuess(started(), firstAnswerName(started()), T0 + 10).state;
    const cashed = endInfiniteRun(s, 'cashout');
    expect(cashed.endReason).toBe('cashout');
    expect(cashed.peakStreak).toBe(s.peakStreak);
    expect(endInfiniteRun(cashed, 'miss')).toBe(cashed);

    const missed = endInfiniteRun(started(), 'miss', 'skip');
    expect(missed.currentStreak).toBe(0);
    expect(missed.lastRound?.outcome).toBe('skip');
  });

  it('reconcile on load ends an expired answering round', () => {
    const s = started();
    expect(reconcileInfiniteRunOnLoad(s, T0 + 5).endedOnLoad).toBe(false);
    const late = reconcileInfiniteRunOnLoad(s, T0 + ROUND_MS + 5);
    expect(late.endedOnLoad).toBe(true);
    expect(late.state.phase).toBe('over');
  });
});

describe('Price config', () => {
  it('label matches the amount Stripe charges', () => {
    expect(INFINITE_PRICE_CENTS).toBe(500);
    expect(INFINITE_PRICE_LABEL).toBe('$5');
  });
});
