import { describe, expect, it } from 'vitest';
import { formatPercent, rarestShareLine, rarityLine } from '../../src/game/rarity.ts';

describe('answer rarity', () => {
  it('formats percentages, including very rare ones', () => {
    expect(formatPercent(3, 100)).toBe('3%');
    expect(formatPercent(1, 300)).toBe('less than 1%');
    expect(formatPercent(0, 10)).toBe('0%');
  });

  it('shows "found by" for answers and a solve rate for misses, once there are enough plays', () => {
    expect(rarityLine({ plays: 40, correct: 30, answerCount: 2 })).toBe('Found by 5% of players');
    expect(rarityLine({ plays: 40, correct: 30, answerCount: null })).toBe('75% of players got this one');
    expect(rarityLine({ plays: 2, correct: 1, answerCount: 1 })).toBe("You're one of the first players to find this one.");
    expect(rarityLine({ plays: 2, correct: 1, answerCount: null })).toBeNull();
    expect(rarityLine(undefined)).toBeNull();
  });

  it('share line brags about the rarest answer only when it is notably rare', () => {
    expect(
      rarestShareLine([
        { plays: 50, correct: 40, answerCount: 20 },
        { plays: 50, correct: 30, answerCount: 2 },
        { plays: 50, correct: 30, answerCount: null },
        undefined,
      ])
    ).toBe('Rarest find: only 4% of players got it');
    expect(rarestShareLine([{ plays: 50, correct: 40, answerCount: 40 }])).toBeNull();
    expect(rarestShareLine([{ plays: 3, correct: 1, answerCount: 1 }])).toBeNull();
  });
});
