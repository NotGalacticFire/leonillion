import { describe, expect, it } from 'vitest';
import { EDITIONS, getActiveEdition, getEdition } from '../../src/data/editions/index.ts';
import { FIRST_DISPATCH_V1 } from '../../src/data/editions/first-dispatch-v1.ts';
import { normalizeKey } from '../../src/game/normalize.ts';
import { matchGuess } from '../../src/game/match.ts';
import {
  compareSheets,
  formatShareText,
  MAX_POINTS,
  scoreAnswer,
  scoreSheet,
  starsFor,
  TIER_POINTS,
} from '../../src/game/scoring.ts';
import { decodeChallenge, encodeChallenge, parseChallengeFromHash } from '../../src/game/challenge.ts';
import { validateEditions } from '../../src/game/validate.ts';
import {
  createInitialRun,
  lockRoundState,
  reconcileRunOnLoad,
  ROUND_MS,
  skipRoundState,
  startRoundState,
  submitGuessState,
} from '../../src/game/run.ts';
import { loadRun, saveRun } from '../../src/game/storage.ts';
import type { Category, Edition, Tier } from '../../src/types.ts';

describe('normalizeKey', () => {
  it('normalizes punctuation, case, whitespace, accents, and leading "the"', () => {
    expect(normalizeKey('K-DST')).toBe('kdst');
    expect(normalizeKey('k dst')).toBe('kdst');
    expect(normalizeKey(' C.J. ')).toBe('cj');
    expect(normalizeKey('Café')).toBe('cafe');
    expect(normalizeKey('The Big Score')).toBe('bigscore');
    expect(normalizeKey('Rock & Roll')).toBe('rockandroll');
    expect(normalizeKey("Trevor's")).toBe('trevors');
  });
});

describe('matchGuess', () => {
  const r1 = FIRST_DISPATCH_V1.categories[0];
  const r2 = FIRST_DISPATCH_V1.categories[1];

  it('matches canonical names and aliases', () => {
    const m1 = matchGuess(r1, '  c.j. ');
    expect(m1.kind).toBe('match');
    if (m1.kind === 'match') expect(m1.answer.id).toBe('carl-johnson');

    const m2 = matchGuess(r2, 'kdst');
    expect(m2.kind).toBe('match');
    if (m2.kind === 'match') expect(m2.answer.id).toBe('k-dst');
  });

  it('returns targeted out-of-scope messages', () => {
    const oos = matchGuess(r1, 'Ryder');
    expect(oos.kind).toBe('out-of-scope');
    if (oos.kind === 'out-of-scope') {
      expect(oos.message).toMatch(/not a lead/i);
    }

    const oos2 = matchGuess(r2, 'Flash FM');
    expect(oos2.kind).toBe('out-of-scope');
  });

  it('accepts unambiguous fuzzy typos (1 edit for len 5-8, 2 edits for len 9+)', () => {
    const res1 = matchGuess(r1, 'Vercetty'); // len 8, OSA dist 1 from vercetti
    expect(res1.kind).toBe('match');
    if (res1.kind === 'match') {
      expect(res1.answer.id).toBe('tommy-vercetti');
      expect(res1.fuzzy).toBe(true);
    }

    const res2 = matchGuess(r1, 'Tommy Vercety'); // len 12, OSA dist 2 from tommyvercetti
    expect(res2.kind).toBe('match');
    if (res2.kind === 'match') {
      expect(res2.answer.id).toBe('tommy-vercetti');
      expect(res2.fuzzy).toBe(true);
    }
  });

  it('rejects ambiguous fuzzy guesses equidistant to two answers', () => {
    const syntheticCategory: Category = {
      id: 'synth',
      label: 'Synth',
      prompt: 'Test?',
      scope: 'Test',
      sources: ['https://example.com'],
      missRevealId: 'alpha',
      answers: [
        { id: 'alpha', name: 'Bakers', aliases: [], tier: 'familiar', reveal: 'A' },
        { id: 'beta', name: 'Makers', aliases: [], tier: 'deep-cut', reveal: 'B' },
      ],
    };
    // "Fakers" is distance 1 from both "bakers" and "makers" -> must be rejected
    const res = matchGuess(syntheticCategory, 'Fakers');
    expect(res.kind).toBe('miss');
  });
});

describe('scoring', () => {
  it('assigns exact tier points and stars with 500 max', () => {
    expect(TIER_POINTS).toEqual({
      familiar: 25,
      'fan-pick': 50,
      'deep-cut': 75,
      legendary: 100,
    });
    expect(starsFor('familiar')).toBe(0);
    expect(starsFor('fan-pick')).toBe(0);
    expect(starsFor('deep-cut')).toBe(1);
    expect(starsFor('legendary')).toBe(1);
    expect(scoreAnswer(null)).toEqual({ points: 0, star: 0 });

    const maxSheet = scoreSheet(FIRST_DISPATCH_V1, [
      'mike-advance',
      'master-sounds',
      'blitz-play',
      'junk-yard',
      'kiki-jenkins',
    ]);
    expect(maxSheet.total).toBe(MAX_POINTS);
    expect(maxSheet.stars).toBe(5);
  });

  it('formats spoiler-free share text cleanly', () => {
    expect(formatShareText('First Dispatch', 325, 3)).toBe(
      'GTA6llion · First Dispatch · ★★★☆☆ · 325/500. Beat my sheet.'
    );
  });

  it('highlights exact matches and earliest biggest swing', () => {
    const cmp = compareSheets(
      FIRST_DISPATCH_V1,
      ['victor-vance', 'master-sounds', 'the-big-score', 'junk-yard', null],
      ['victor-vance', 'k-rose', 'blitz-play', 'ocean-beach', 'kiki-jenkins']
    );
    expect(cmp.theirs.total).toBe(300);
    expect(cmp.yours.total).toBe(325);
    expect(cmp.exactMatches).toEqual([true, false, false, false, false]);
    expect(cmp.biggestSwingIndex).toBe(4);
    expect(cmp.biggestSwingAmount).toBe(100);
  });
});

describe('challenge codec', () => {
  const lookup = (id: string) => getEdition(id);

  it('roundtrips valid answers and misses', () => {
    const answers: (string | null)[] = [
      'victor-vance',
      'master-sounds',
      'the-big-score',
      'junk-yard',
      null,
    ];
    const code = encodeChallenge(FIRST_DISPATCH_V1.id, answers);
    const decoded = decodeChallenge(code, lookup);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.editionId).toBe(FIRST_DISPATCH_V1.id);
      expect(decoded.answers).toEqual(answers);
    }
  });

  it('rejects every malformed or tampered challenge code', () => {
    const badRaw = [
      '%%%',
      'abc',
      btoa('2|first-dispatch-v1|_|_|_|_|_').replace(/=+$/, ''),
      btoa('1|nope-v9|_|_|_|_|_').replace(/=+$/, ''),
      btoa('1|first-dispatch-v1|_|_|_|_').replace(/=+$/, ''), // only 4 answers
      btoa('1|first-dispatch-v1|not-a-real-id|_|_|_|_').replace(/=+$/, ''),
      btoa('1|first-dispatch-v1|wctr|_|_|_|_').replace(/=+$/, ''), // wctr belongs to R2, not R1
    ];
    for (const code of badRaw) {
      const res = decodeChallenge(code, lookup);
      expect(res.ok).toBe(false);
    }
  });

  it('parses #c= regardless of extra hash parameters in either order', () => {
    const code = encodeChallenge(FIRST_DISPATCH_V1.id, [
      'carl-johnson',
      'k-dst',
      'the-big-score',
      'ocean-beach',
      'roman-bellic',
    ]);
    expect(parseChallengeFromHash(`#c=${code}&ref=friend`)).toBe(code);
    expect(parseChallengeFromHash(`#ref=friend&c=${code}`)).toBe(code);
    expect(decodeChallenge(parseChallengeFromHash(`#c=${code}&ref=friend`)!, lookup).ok).toBe(true);
  });
});

describe('validateEditions', () => {
  function cloneFirst(): Edition {
    return structuredClone(FIRST_DISPATCH_V1);
  }

  it('passes on the real launch edition with 0 errors and 0 warnings', () => {
    const report = validateEditions(EDITIONS);
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
  });

  it('catches duplicate answer IDs', () => {
    const ed = cloneFirst();
    ed.categories[0].answers[1].id = ed.categories[0].answers[0].id;
    const report = validateEditions([ed]);
    expect(report.errors.some((e) => /duplicate answer id/i.test(e))).toBe(true);
  });

  it('catches colliding normalized aliases within a category', () => {
    const ed = cloneFirst();
    ed.categories[0].answers[1].aliases.push('C.J.');
    const report = validateEditions([ed]);
    expect(report.errors.some((e) => /collides between/i.test(e))).toBe(true);
  });

  it('catches invalid tiers', () => {
    const ed = cloneFirst();
    ed.categories[0].answers[0].tier = 'mythic' as Tier;
    const report = validateEditions([ed]);
    expect(report.errors.some((e) => /invalid tier/i.test(e))).toBe(true);
  });

  it('catches missing source references', () => {
    const ed = cloneFirst();
    ed.categories[2].sources = [];
    const report = validateEditions([ed]);
    expect(report.errors.some((e) => /missing source/i.test(e))).toBe(true);
  });
});

describe('round state machine & lockRound', () => {
  it('locks a round exactly once even if called twice', () => {
    const init = startRoundState(createInitialRun(FIRST_DISPATCH_V1.id), 1000);
    const first = lockRoundState(FIRST_DISPATCH_V1, init, 'timeout', null, 21000, 0);
    expect(first.locked).toBe(true);
    expect(first.state.rounds).toHaveLength(1);
    expect(first.state.phase).toBe('reveal');

    const second = lockRoundState(FIRST_DISPATCH_V1, first.state, 'correct', 'carl-johnson', 21050, 0);
    expect(second.locked).toBe(false);
    expect(second.state.rounds).toHaveLength(1);
    expect(second.state.rounds[0].outcome).toBe('timeout');
  });

  it('rejects a late submission at or after the deadline as a timeout', () => {
    const init = startRoundState(createInitialRun(FIRST_DISPATCH_V1.id), 1000);
    const late = submitGuessState(FIRST_DISPATCH_V1, init, 'Carl Johnson', 1000 + ROUND_MS);
    expect(late.kind).toBe('locked');
    if (late.kind === 'locked') {
      expect(late.outcome).toBe('timeout');
      expect(late.state.rounds[0].points).toBe(0);
    }
  });

  it('reconciles expired answering state on load and heals already-locked answering state', () => {
    const init = startRoundState(createInitialRun(FIRST_DISPATCH_V1.id), 1000);
    const { state, timedOutOnLoad } = reconcileRunOnLoad(FIRST_DISPATCH_V1, init, 25000);
    expect(timedOutOnLoad).toBe(true);
    expect(state.phase).toBe('reveal');
    expect(state.rounds[0].outcome).toBe('timeout');

    const corrupted = { ...init, rounds: state.rounds };
    const healed = reconcileRunOnLoad(FIRST_DISPATCH_V1, corrupted, 25000);
    expect(healed.timedOutOnLoad).toBe(false);
    expect(healed.state.phase).toBe('reveal');
  });

  it('treats a skip at or after deadline as a timeout', () => {
    const init = startRoundState(createInitialRun(FIRST_DISPATCH_V1.id), 1000);
    const lateSkip = skipRoundState(FIRST_DISPATCH_V1, init, 1000 + ROUND_MS);
    expect(lateSkip.locked).toBe(true);
    expect(lateSkip.state.rounds[0].outcome).toBe('timeout');
  });

  it('falls back to in-memory storage when localStorage.setItem throws', () => {
    const origWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    };
    try {
      const run = startRoundState(createInitialRun(FIRST_DISPATCH_V1.id), 1000);
      saveRun(run);
      const reloaded = loadRun(FIRST_DISPATCH_V1.id);
      expect(reloaded?.phase).toBe('answering');
      expect(reloaded?.deadline).toBe(1000 + ROUND_MS);
    } finally {
      if (origWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = origWindow;
      }
    }
  });
});

describe('getActiveEdition', () => {
  it('keeps First Dispatch active today and on far-future dates when it is the only edition', () => {
    expect(getActiveEdition(new Date('2026-12-01T12:00:00')).id).toBe('first-dispatch-v1');
    expect(getActiveEdition(new Date('2030-06-15T12:00:00')).id).toBe('first-dispatch-v1');
  });

  it('switches to a future dated edition once its local activeFrom date arrives', () => {
    const future: Edition = {
      ...structuredClone(FIRST_DISPATCH_V1),
      id: 'second-dispatch-v1',
      title: 'Second Dispatch',
      number: 2,
      activeFrom: '2027-01-15',
    };
    const list = [FIRST_DISPATCH_V1, future];
    expect(getActiveEdition(new Date('2027-01-14T23:59:00'), list).id).toBe('first-dispatch-v1');
    expect(getActiveEdition(new Date('2027-01-15T00:01:00'), list).id).toBe('second-dispatch-v1');
  });
});
