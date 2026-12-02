import { describe, expect, it } from 'vitest';
import {
  ALL_CATEGORIES,
  buildDailyEdition,
  EDITIONS,
  getActiveEdition,
  getEdition,
  LAUNCH_DATE,
} from '../../src/data/editions/index.ts';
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
import { validateCategoryBank, validateEditions } from '../../src/game/validate.ts';
import {
  createInitialRun,
  lockRoundState,
  reconcileRunOnLoad,
  ROUND_MS,
  skipRoundState,
  startRoundState,
  submitGuessState,
} from '../../src/game/run.ts';
import {
  loadPrefs,
  loadRun,
  loadStats,
  recordCompletedEdition,
  savePrefs,
  saveRun,
} from '../../src/game/storage.ts';
import type { Category, Edition, Tier } from '../../src/types.ts';

const DAY_ONE = buildDailyEdition(LAUNCH_DATE);

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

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
  const r1 = DAY_ONE.categories[0]; // protagonists
  const r2 = DAY_ONE.categories[1]; // vi-regions (GTA VI only!)
  const r3 = DAY_ONE.categories[2]; // sa-radio

  it('matches canonical names and aliases across All-GTA and GTA VI categories', () => {
    const m1 = matchGuess(r1, '  c.j. ');
    expect(m1.kind).toBe('match');
    if (m1.kind === 'match') expect(m1.answer.id).toBe('carl-johnson');

    const mVi = matchGuess(r2, 'mt kalaga');
    expect(mVi.kind).toBe('match');
    if (mVi.kind === 'match') expect(mVi.answer.id).toBe('mount-kalaga');

    const m3 = matchGuess(r3, 'kdst');
    expect(m3.kind).toBe('match');
    if (m3.kind === 'match') expect(m3.answer.id).toBe('k-dst');
  });

  it('returns targeted out-of-scope messages', () => {
    const oos = matchGuess(r1, 'Ryder');
    expect(oos.kind).toBe('out-of-scope');
    if (oos.kind === 'out-of-scope') {
      expect(oos.message).toMatch(/not a lead/i);
    }

    const oosVi = matchGuess(r2, 'Miami');
    expect(oosVi.kind).toBe('out-of-scope');
    if (oosVi.kind === 'out-of-scope') {
      expect(oosVi.message).toMatch(/Leonida/i);
    }
  });

  it('accepts unambiguous fuzzy typos (1 edit for len 5-8, 2 edits for len 9+)', () => {
    const res1 = matchGuess(r1, 'Vercetty');
    expect(res1.kind).toBe('match');
    if (res1.kind === 'match') {
      expect(res1.answer.id).toBe('tommy-vercetti');
      expect(res1.fuzzy).toBe(true);
    }

    const res2 = matchGuess(r1, 'Tommy Vercety');
    expect(res2.kind).toBe('match');
    if (res2.kind === 'match') {
      expect(res2.answer.id).toBe('tommy-vercetti');
      expect(res2.fuzzy).toBe(true);
    }
  });

  it('rejects ambiguous fuzzy guesses equidistant to two answers', () => {
    const syntheticCategory: Category = {
      id: 'synth',
      era: 'series',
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
    const res = matchGuess(syntheticCategory, 'Fakers');
    expect(res.kind).toBe('miss');
  });
});

describe('scoring & Leonillion share text', () => {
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

    const maxSheet = scoreSheet(DAY_ONE, [
      'mike-advance',
      'mount-kalaga',
      'master-sounds',
      'blitz-play',
      'kiki-jenkins',
    ]);
    expect(maxSheet.total).toBe(MAX_POINTS);
    expect(maxSheet.stars).toBe(5);
  });

  it('formats spoiler-free Leonillion share text cleanly', () => {
    expect(formatShareText('First Dispatch', 325, 3)).toBe(
      'Leonillion · First Dispatch · ★★★☆☆ · 325/500. Beat my sheet.'
    );
    expect(formatShareText('First Dispatch', 325, 3, ['familiar', null, 'deep-cut', 'legendary', 'fan-pick'])).toBe(
      'Leonillion · First Dispatch · ★★★☆☆ · 325/500. Beat my sheet.\n🟨⬛🟥🟪🟧'
    );
  });

  it('highlights exact matches and earliest biggest swing', () => {
    const cmp = compareSheets(
      DAY_ONE,
      ['victor-vance', 'mount-kalaga', 'k-rose', 'blitz-play', null],
      ['victor-vance', 'vice-city-vi', 'master-sounds', 'the-big-score', 'kiki-jenkins']
    );
    expect(cmp.theirs.total).toBe(300);
    expect(cmp.yours.total).toBe(325);
    expect(cmp.exactMatches).toEqual([true, false, false, false, false]);
    expect(cmp.biggestSwingIndex).toBe(4);
    expect(cmp.biggestSwingAmount).toBe(100);
  });
});

describe('challenge codec & edition resolution', () => {
  const lookup = (id: string) => getEdition(id);

  it('roundtrips daily edition IDs and resolves legacy first-dispatch-v1', () => {
    const answers: (string | null)[] = [
      'victor-vance',
      'mount-kalaga',
      'k-rose',
      'blitz-play',
      null,
    ];
    const code = encodeChallenge(DAY_ONE.id, answers);
    const decoded = decodeChallenge(code, lookup);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.editionId).toBe(DAY_ONE.id);
      expect(decoded.answers).toEqual(answers);
    }

    // Legacy first-dispatch-v1 links still work
    expect(getEdition('first-dispatch-v1')?.id).toBe('first-dispatch-v1');
    // Future daily edition IDs decode deterministically
    expect(getEdition('daily-2026-12-02')?.number).toBe(2);
  });

  it('rejects malformed or tampered challenge codes', () => {
    const badRaw = [
      '%%%',
      'abc',
      btoa('2|daily-2026-12-01|_|_|_|_|_').replace(/=+$/, ''),
      btoa('1|nope-v9|_|_|_|_|_').replace(/=+$/, ''),
      btoa('1|daily-2026-12-01|_|_|_|_').replace(/=+$/, ''),
      btoa('1|daily-2026-12-01|not-a-real-id|_|_|_|_').replace(/=+$/, ''),
      btoa('1|daily-2026-12-01|wctr|_|_|_|_').replace(/=+$/, ''),
    ];
    for (const code of badRaw) {
      expect(decodeChallenge(code, lookup).ok).toBe(false);
    }
  });

  it('parses #c= regardless of extra hash parameters in either order', () => {
    const code = encodeChallenge(DAY_ONE.id, [
      'carl-johnson',
      'vice-city-vi',
      'k-dst',
      'the-big-score',
      'roman-bellic',
    ]);
    expect(parseChallengeFromHash(`#c=${code}&ref=friend`)).toBe(code);
    expect(parseChallengeFromHash(`#ref=friend&c=${code}`)).toBe(code);
    expect(decodeChallenge(parseChallengeFromHash(`#c=${code}&ref=friend`)!, lookup).ok).toBe(true);
  });
});

describe('validation & 30-day automatic daily schedule', () => {
  function cloneFirst(): Edition {
    return structuredClone(DAY_ONE);
  }

  it('validates the full 15-category bank and 30 consecutive daily editions with 0 errors and 0 repeats', () => {
    const bankRep = validateCategoryBank(ALL_CATEGORIES);
    expect(bankRep.errors).toEqual([]);
    expect(bankRep.warnings).toEqual([]);

    const days = Array.from({ length: 30 }, (_, i) => buildDailyEdition(addDays(LAUNCH_DATE, i)));
    const edRep = validateEditions([...days, FIRST_DISPATCH_V1]);
    expect(edRep.errors).toEqual([]);
    expect(edRep.warnings).toEqual([]);

    for (let i = 0; i < days.length; i++) {
      expect(days[i].categories.filter((c) => c.era === 'gta6')).toHaveLength(1);
      expect(days[i].categories.filter((c) => c.era === 'series')).toHaveLength(4);
      if (i > 0) {
        const prev = new Set(days[i - 1].categories.map((c) => c.id));
        for (const cat of days[i].categories) {
          expect(prev.has(cat.id)).toBe(false);
        }
      }
    }
  });

  it('catches duplicate answer IDs, colliding aliases, invalid tiers, and missing sources', () => {
    const dupId = cloneFirst();
    dupId.categories[0].answers[1].id = dupId.categories[0].answers[0].id;
    expect(validateEditions([dupId]).errors.some((e) => /duplicate answer id/i.test(e))).toBe(true);

    const dupAlias = cloneFirst();
    dupAlias.categories[0].answers[1].aliases.push('C.J.');
    expect(validateEditions([dupAlias]).errors.some((e) => /collides between/i.test(e))).toBe(true);

    const badTier = cloneFirst();
    badTier.categories[0].answers[0].tier = 'mythic' as Tier;
    expect(validateEditions([badTier]).errors.some((e) => /invalid tier/i.test(e))).toBe(true);

    const noSrc = cloneFirst();
    noSrc.categories[2].sources = [];
    expect(validateEditions([noSrc]).errors.some((e) => /missing source/i.test(e))).toBe(true);
  });

  it('auto-updates active edition every calendar day', () => {
    const d1 = getActiveEdition(new Date('2026-12-01T12:00:00'));
    const d2 = getActiveEdition(new Date('2026-12-02T00:01:00'));
    const d3 = getActiveEdition(new Date('2026-12-03T18:00:00'));
    expect(d1.id).toBe('daily-2026-12-01');
    expect(d1.title).toBe('First Dispatch');
    expect(d2.id).toBe('daily-2026-12-02');
    expect(d2.title).toBe('Dispatch #002');
    expect(d3.id).toBe('daily-2026-12-03');
    expect(d3.title).toBe('Dispatch #003');
    expect(EDITIONS.length).toBeGreaterThanOrEqual(1);
  });
});

describe('round state machine, lockRound, and cookie + localStorage persistence', () => {
  it('locks a round exactly once and treats late submit/skip as timeout', () => {
    const init = startRoundState(createInitialRun(DAY_ONE.id), 1000);
    const first = lockRoundState(DAY_ONE, init, 'timeout', null, 21000, 0);
    expect(first.locked).toBe(true);
    expect(first.state.rounds).toHaveLength(1);

    const second = lockRoundState(DAY_ONE, first.state, 'correct', 'carl-johnson', 21050, 0);
    expect(second.locked).toBe(false);
    expect(second.state.rounds).toHaveLength(1);

    const lateSubmit = submitGuessState(DAY_ONE, init, 'Carl Johnson', 1000 + ROUND_MS);
    expect(lateSubmit.kind).toBe('locked');
    if (lateSubmit.kind === 'locked') expect(lateSubmit.outcome).toBe('timeout');

    const lateSkip = skipRoundState(DAY_ONE, init, 1000 + ROUND_MS);
    expect(lateSkip.locked).toBe(true);
    expect(lateSkip.state.rounds[0].outcome).toBe('timeout');

    const { state: healed, timedOutOnLoad } = reconcileRunOnLoad(
      DAY_ONE,
      { ...init, rounds: first.state.rounds },
      25000
    );
    expect(timedOutOnLoad).toBe(false);
    expect(healed.phase).toBe('reveal');
  });

  it('persists prefs, active runs, and completed career stats in cookies even if localStorage is cleared', () => {
    const origWindow = (globalThis as { window?: unknown }).window;
    const origDocument = (globalThis as { document?: unknown }).document;
    const lsMap = new Map<string, string>();
    const cookieJar = new Map<string, string>();

    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => lsMap.get(k) ?? null,
        setItem: (k: string, v: string) => lsMap.set(k, v),
        clear: () => lsMap.clear(),
      },
    };
    (globalThis as { document?: unknown }).document = {
      get cookie() {
        return Array.from(cookieJar.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');
      },
      set cookie(str: string) {
        const pair = str.split(';')[0] ?? '';
        const eq = pair.indexOf('=');
        if (eq > 0) cookieJar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
      },
    };

    try {
      savePrefs({ muted: true });
      const activeRun = startRoundState(createInitialRun(DAY_ONE.id), 5000);
      saveRun(activeRun);

      // Simulate clearing localStorage: cookies alone must restore both prefs and run
      lsMap.clear();
      expect(loadPrefs().muted).toBe(true);
      const fromCookie = loadRun(DAY_ONE.id, DAY_ONE);
      expect(fromCookie?.phase).toBe('answering');
      expect(fromCookie?.deadline).toBe(5000 + ROUND_MS);

      // Record a completed edition and verify cookie stats & reconstruction after localStorage.clear()
      const doneRun = {
        ...activeRun,
        phase: 'done' as const,
        deadline: null,
        roundIndex: 4,
        rounds: [
          { outcome: 'correct' as const, answerId: 'victor-vance', points: 75, star: 1 as const, remainingMs: 9000 },
          { outcome: 'correct' as const, answerId: 'mount-kalaga', points: 100, star: 1 as const, remainingMs: 8000 },
          { outcome: 'correct' as const, answerId: 'k-rose', points: 25, star: 0 as const, remainingMs: 7000 },
          { outcome: 'correct' as const, answerId: 'blitz-play', points: 100, star: 1 as const, remainingMs: 6000 },
          { outcome: 'skip' as const, answerId: null, points: 0, star: 0 as const, remainingMs: 5000 },
        ],
      };
      recordCompletedEdition(DAY_ONE, doneRun);
      lsMap.clear();
      cookieJar.delete('leonillion_run'); // remove active run cookie too; force stats cookie reconstruction!

      const stats = loadStats();
      expect(stats.played).toBe(1);
      expect(stats.streak).toBe(1);
      expect(stats.bestScore).toBe(300);
      expect(stats.totalStars).toBe(3);

      const reconstructed = loadRun(DAY_ONE.id, DAY_ONE);
      expect(reconstructed?.phase).toBe('done');
      expect(reconstructed?.rounds[1].answerId).toBe('mount-kalaga');
    } finally {
      if (origWindow === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = origWindow;
      if (origDocument === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = origDocument;
    }
  });

  it('treats words shared by most answers as optional (e.g. "Snapmatic")', () => {
    const cat = ALL_CATEGORIES.find((c) => c.id === 'vi-snapmatic-animals')!;
    const hit = (g: string) => {
      const r = matchGuess(cat, g);
      return r.kind === 'match' ? r.answer.name : r.kind;
    };
    expect(hit('alligator')).toBe('Snapmatic Alligator');
    expect(hit('aligator')).toBe('Snapmatic Alligator');
    expect(hit('swamp alligator')).toBe('Snapmatic Swamp Alligator');
    expect(hit('snapmatic')).toBe('miss');
  });
});
