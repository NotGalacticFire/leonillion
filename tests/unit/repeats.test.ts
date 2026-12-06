/**
 * Repeat elimination (c6): shared canonical identity, a never-reuse daily schedule with disclosed
 * replays, hard daily reservations, and player-wide Infinite history (Infinite deals + synced daily
 * plays) on the REAL Worker handler, real migrations (Node's built-in SQLite as D1) and the real
 * bundled catalog. No network, keys or production storage.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildCatalogIdentity } from '../../src/game/catalogIdentity.ts';
import {
  BUNDLED_IDENTITY_ORDER,
  LAUNCH_DATE,
  SCHEDULE_V3_FROM,
  addDaysIso,
  buildDailyEdition,
  buildViDailyEdition,
  createNoRepeatPlanner,
  dailyCanonical,
  dailyReservedCanonicals,
  dailyReservedIds,
} from '../../src/data/editions/index.ts';
import { pickSet, withoutReserved } from '../../src/game/infinitePool.ts';
import { renderIntroScreen } from '../../src/ui/intro.ts';
import { renderRoundScreen } from '../../src/ui/round.ts';
import { renderInfiniteScreen } from '../../src/ui/infinite.ts';
import { createEmptyStats } from '../../src/game/storage.ts';
import type { Category, Edition, InfiniteSet } from '../../src/types.ts';
import { SqliteD1 } from '../helpers/d1-sqlite.ts';
import { dealInfiniteSet } from '../../worker/infinite.ts';
import { STATIC_CATEGORIES, loadCatalogIdentity, loadCategories, loadInfinitePool } from '../../worker/categories.ts';
import preV3 from './fixtures/editions-pre-v3.json';

const MIGRATIONS = path.resolve(import.meta.dirname, '../../migrations');

function cat(id: string, era: 'gta6' | 'series', names: string[], extra: Partial<Category> = {}): Category {
  return {
    id,
    era,
    label: id,
    prompt: `Name a member of fixture group ${id}.`,
    scope: 'Synthetic fixture.',
    sources: ['https://example.invalid/fixture'],
    missRevealId: `${id}-a0`,
    answers: names.map((name, i) => ({ id: `${id}-a${i}`, name, aliases: [], tier: 'familiar', reveal: 'Fixture.' })),
    ...extra,
  };
}
const names = (prefix: string, n = 8) => Array.from({ length: n }, (_, i) => `${prefix} member ${i}`);

describe('canonical category identity', () => {
  it('treats renamed, alias-preserving and overlapping answer sets as one category', () => {
    const original = cat('orig', 'series', names('alpha'));
    const renamed = cat('renamed', 'series', names('alpha').map((n) => `Renamed ${n}`));
    renamed.answers.forEach((a, i) => (a.aliases = [`alpha member ${i}`]));
    renamed.prompt = 'Completely different wording for the same list?';
    const overlap = cat('overlap', 'series', [...names('alpha', 4), ...names('beta', 4)]);
    const distinct = cat('distinct', 'series', [...names('alpha', 3), ...names('gamma', 7)]);
    const samePrompt = cat('same-prompt', 'series', names('delta'), { prompt: '  NAME a member of fixture group ORIG! ' });
    const id = buildCatalogIdentity([original, renamed, overlap, distinct, samePrompt]);
    expect(id.canonical('renamed')).toBe('orig');
    expect(id.canonical('overlap')).toBe('orig');
    expect(id.canonical('same-prompt')).toBe('orig');
    expect(id.canonical('distinct')).toBe('distinct'); // 3 of 10 shared: a different category
    expect(id.canonical('unknown-id')).toBe('unknown-id');
  });

  it('keeps canonical keys stable when newer rows are appended (history never needs migrating)', () => {
    const a = cat('a', 'series', names('alpha'));
    const b = cat('b', 'series', names('beta'));
    const before = buildCatalogIdentity([a, b]);
    const bridge = cat('bridge', 'series', [...names('alpha', 4), ...names('beta', 4)]);
    const after = buildCatalogIdentity([a, b, bridge]);
    expect(before.canonical('a')).toBe('a');
    expect(after.canonical('a')).toBe('a');
    expect(after.canonical('bridge')).toBe('a');
    // A bridging row merges classes; raw-id history still maps correctly at read time.
    expect(after.members('b').sort()).toEqual(['a', 'b', 'bridge']);
  });

  it('finds the real duplicates in the bundled catalog without changing any row', () => {
    const groups = buildCatalogIdentity(BUNDLED_IDENTITY_ORDER).duplicateGroups().map((g) => g.ids.sort().join('='));
    expect(groups.sort()).toEqual(['gta3-radio=lcs-broadcast-stations', 'vc-radio=vcs-radio', 'vi-counties-keys=vi-regions']);
    expect(STATIC_CATEGORIES.map((c) => c.id)).toContain('vcs-radio'); // nothing deleted
  });
});

describe('daily schedule', () => {
  it('leaves every day before SCHEDULE_V3_FROM exactly as published', () => {
    const fixture = preV3 as Record<string, string[]>;
    expect(Object.keys(fixture).length).toBeGreaterThanOrEqual(2 * 9);
    for (const [editionId, ids] of Object.entries(fixture)) {
      const date = editionId.replace(/^(vi-)?daily-/, '');
      expect(date < SCHEDULE_V3_FROM).toBe(true);
      const ed = editionId.startsWith('vi-') ? buildViDailyEdition(date) : buildDailyEdition(date);
      expect(ed.categories.map((c) => c.id), editionId).toEqual(ids);
      expect(ed.replays).toBeUndefined();
    }
  });

  it('never repeats a canonical category across days or tracks without disclosing it (real bank, 365 days)', () => {
    const lastRun = new Map<string, string>();
    for (let i = 0; i < 365; i++) {
      const d = addDaysIso(SCHEDULE_V3_FROM, i - 12);
      if (d < LAUNCH_DATE) continue;
      const eds = [buildDailyEdition(d), buildViDailyEdition(d)];
      const today = eds.flatMap((e) => e.categories.map((c) => dailyCanonical(c.id)));
      // Published pre-v3 days are frozen as they ran (launch day had vi-regions in both tracks).
      if (d >= SCHEDULE_V3_FROM) expect(new Set(today).size, `same category in both tracks on ${d}`).toBe(today.length);
      for (const ed of eds) {
        expect(ed.categories).toHaveLength(5);
        for (const c of ed.categories) {
          const prev = lastRun.get(dailyCanonical(c.id));
          if (d >= SCHEDULE_V3_FROM) {
            expect(Boolean(prev) === Boolean(ed.replays?.includes(c.id)), `${ed.id} ${c.id} last ${prev}`).toBe(true);
          }
        }
      }
      for (const key of today) lastRun.set(key, d);
    }
  });

  it('uses fresh inventory first (oldest addedOn), skips renamed duplicates, and discloses replays only after exhaustion', () => {
    const vi = Array.from({ length: 13 }, (_, i) => cat(`v${i}`, 'gta6', names(`vi${i}`)));
    const series = Array.from({ length: 10 }, (_, i) => cat(`s${i}`, 'series', names(`se${i}`), { addedOn: i < 5 ? '2030-01-01' : '2030-01-02' }));
    const dupe = cat('s-renamed', 'series', names('se0').map((n) => `${n} (renamed)`), { addedOn: '2030-01-01' });
    dupe.answers.forEach((a, i) => (a.aliases = [`se0 member ${i}`]));
    const identity = buildCatalogIdentity([...vi, ...series, dupe]);
    const planner = createNoRepeatPlanner({
      vi,
      series: [...series, dupe],
      canonical: (id) => identity.canonical(id),
      lastUsed: new Map([['v12', '2029-12-30']]), // v12 already ran before the planner starts
      from: '2030-01-01',
    });
    const days = planner.plan('2030-01-05');
    const seen = new Map<string, string>();
    for (const day of days) {
      for (const c of [...day.all, ...day.vi]) {
        const key = identity.canonical(c.id);
        const repeat = seen.has(key) || key === 'v12';
        expect(day.replays.includes(c.id), `${day.date} ${c.id}`).toBe(repeat);
        seen.set(key, day.date);
      }
      expect(day.all).toHaveLength(5);
      expect(day.vi).toHaveLength(5);
    }
    // 12 fresh VI at 6/day: two full fresh days, then disclosed replays.
    expect(days[0].replays).toEqual([]);
    expect(days[1].replays).toEqual([]);
    expect(days[2].replays.length).toBeGreaterThan(0);
    // addedOn order: the 2030-01-01 series rows run before the 2030-01-02 ones.
    expect(days[0].all.filter((c) => c.era === 'series').every((c) => c.addedOn === '2030-01-01')).toBe(true);
    expect(days.flatMap((d) => [...d.all, ...d.vi]).some((c) => c.id === 's-renamed')).toBe(
      days.flatMap((d) => d.replays).includes('s-renamed')
    );
  });

  it('adding a future category never changes days that were already planned', () => {
    const vi = Array.from({ length: 8 }, (_, i) => cat(`v${i}`, 'gta6', names(`vi${i}`)));
    const series = Array.from({ length: 8 }, (_, i) => cat(`s${i}`, 'series', names(`se${i}`)));
    const make = (extra: Category[]) => {
      const all = [...vi, ...series, ...extra];
      const identity = buildCatalogIdentity(all);
      return createNoRepeatPlanner({
        vi: [...vi, ...extra.filter((c) => c.era === 'gta6')],
        series: [...series, ...extra.filter((c) => c.era === 'series')],
        canonical: (id) => identity.canonical(id),
        lastUsed: new Map(),
        from: '2030-01-01',
      }).plan('2030-01-04');
    };
    const before = make([]);
    const after = make([cat('late', 'series', names('late'), { addedOn: '2030-01-04' })]);
    expect(after.slice(0, 3)).toEqual(before.slice(0, 3));
    expect(after[3].all.map((c) => c.id)).toContain('late'); // fresh beats a replay on its first day
  });
});

describe('hard daily reservation', () => {
  it('withholds categories until their first daily run has passed in every time zone', () => {
    for (const today of ['2026-12-05', '2026-12-08', SCHEDULE_V3_FROM, addDaysIso(SCHEDULE_V3_FROM, 30)]) {
      const reserved = dailyReservedCanonicals(today);
      const firstRun = new Map<string, string>();
      for (let d = LAUNCH_DATE; d <= addDaysIso(today, 1); d = addDaysIso(d, 1)) {
        for (const c of [...buildDailyEdition(d).categories, ...buildViDailyEdition(d).categories]) {
          if (!firstRun.has(dailyCanonical(c.id))) firstRun.set(dailyCanonical(c.id), d);
        }
      }
      for (const [key, first] of firstRun) {
        expect(reserved.has(key), `${today}: ${key} first ran ${first}`).toBe(first > addDaysIso(today, -2));
      }
    }
    // Expansion to raw ids includes every bundled member of a reserved class.
    const ids = dailyReservedIds('2026-12-05');
    expect(ids.has('vi-bikes')).toBe(true); // first ran 2026-12-04
    expect(ids.has('protagonists')).toBe(false); // first ran at launch
  });

  it('withoutReserved removes every member of a reserved canonical class', () => {
    const pool = [
      { id: 'a', era: 'series' as const, canonical: 'a' },
      { id: 'a-dupe', era: 'series' as const, canonical: 'a' },
      { id: 'b', era: 'series' as const },
    ];
    expect(withoutReserved(pool, new Set(['a'])).map((c) => c.id)).toEqual(['b']);
  });

  it('pickSet deals one row per canonical class and treats a seen class as seen', () => {
    const pool = [
      ...Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, era: 'series' as const })),
      { id: 'c0-dupe', era: 'series' as const, canonical: 'c0' },
    ];
    for (let s = 0; s < 20; s++) {
      const r = pickSet(pool, [], 'all', () => (s + 0.5) / 20, 5);
      const keys = r.ids.map((id) => (id === 'c0-dupe' ? 'c0' : id));
      expect(new Set(keys).size).toBe(5);
    }
    const r = pickSet(pool, ['c0'], 'all', () => 0.3, 5);
    expect(r.ids).not.toContain('c0-dupe');
    expect(r.ids).not.toContain('c0');
    expect(r.freshCount).toBe(5);
  });
});

// ---------- real Worker handler on SQLite D1 with real migrations ----------

const tmpDirs: string[] = [];
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function openDb(file?: string): { d1: SqliteD1; file: string } {
  const f = file ?? path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'leon-repeats-')), 'd1.sqlite');
  if (!file) tmpDirs.push(path.dirname(f));
  const d1 = new SqliteD1(f);
  d1.migrate(MIGRATIONS);
  return { d1, file: f };
}

function addPlayer(d1: SqliteD1, id: string, completedEditions: string[] = []) {
  d1.db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, 0)').run(id, `${id}@fixture.invalid`);
  d1.db.prepare("INSERT INTO purchases (id, user_id, product, amount, currency, created_at) VALUES (?, ?, 'infinite', 0, 'usd', 0)").run(`p-${id}`, id);
  if (completedEditions.length) {
    const daily = { ...createEmptyStats(), completed: Object.fromEntries(completedEditions.map((e) => [e, [null, null, null, null, null]])) };
    d1.db
      .prepare('INSERT INTO user_stats (user_id, daily_json, infinite_json, updated_at) VALUES (?, ?, ?, 0)')
      .run(id, JSON.stringify(daily), JSON.stringify({}));
  }
}

function addAiCategory(d1: SqliteD1, c: Category, createdAt: number, status = 'published') {
  d1.db
    .prepare("INSERT INTO ai_categories (id, era, prompt_key, json, status, model, check_notes, created_at) VALUES (?, ?, ?, ?, ?, 'fixture', '', ?)")
    .run(c.id, c.era, c.prompt.toLowerCase(), JSON.stringify(c), status, createdAt);
}

async function deal(d1: SqliteD1, user: string, filter: 'gta6' | 'all', today: string): Promise<InfiniteSet> {
  const req = new Request('https://leonillion.test/api/infinite/set', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ filter }),
  });
  const res = await dealInfiniteSet({ DB: d1 } as never, req, { id: user } as never, {
    loadInfinitePool,
    loadCategories,
    today: () => today,
  });
  const body = (await res.json()) as { set: InfiniteSet };
  return body.set;
}

describe('Infinite dealing with player-wide history (real handler, real migrations)', () => {
  const TODAY = addDaysIso(SCHEDULE_V3_FROM, 3);

  it('never deals a category the player saw in the daily, in either filter, in an earlier set, after restart, or as a renamed duplicate', async () => {
    const { d1, file } = openDb();
    const played = ['daily-2026-12-01', 'vi-daily-2026-12-01', 'daily-2026-12-03', 'vi-daily-2026-12-04'];
    addPlayer(d1, 'p1', played);
    // A later AI row that duplicates bundled vc-radio under new names (old names kept as aliases).
    const vc = STATIC_CATEGORIES.find((c) => c.id === 'vc-radio')!;
    addAiCategory(d1, {
      ...vc,
      id: 'ai-vice-city-stations-zz',
      label: 'Vice City FM',
      prompt: 'Which station could you tune to in 2002 Vice City?',
      answers: vc.answers.map((a) => ({ ...a, name: `${a.name} (radio)`, aliases: [a.name] })),
    }, 100);
    const dailyIds = played.flatMap((e) =>
      (e.startsWith('vi-') ? buildViDailyEdition(e.slice(9)) : buildDailyEdition(e.slice(6))).categories.map((c) => c.id)
    );
    const identity = await loadCatalogIdentity({ DB: d1 } as never);
    const seenKeys = new Set(dailyIds.map((id) => identity.canonical(id)));
    expect(identity.canonical('ai-vice-city-stations-zz')).toBe('vc-radio');

    let db = d1;
    const dealt: string[] = [];
    const reservedKeys = new Set([...dailyReservedIds(TODAY)].map((id) => identity.canonical(id)));
    const filters: ('gta6' | 'all')[] = ['gta6', 'all', 'gta6', 'all', 'all', 'gta6'];
    let sawExhaustion = false;
    for (const [i, filter] of filters.entries()) {
      if (i === 3) {
        db.close(); // restart: a new isolate/connection on the same database
        db = openDb(file).d1;
      }
      // Unseen supply BEFORE this deal (canonical classes, eligible for the filter, not reserved).
      const pool = await loadInfinitePool({ DB: db } as never);
      const unseen = new Set(
        pool
          .filter((c) => filter === 'all' || c.era === 'gta6')
          .map((c) => c.canonical ?? c.id)
          .filter((k) => !seenKeys.has(k) && !reservedKeys.has(k))
      );
      const set = await deal(db, 'p1', filter, TODAY);
      expect(set.categories).toHaveLength(5);
      const keys = set.categories.map((c) => identity.canonical(c.id));
      expect(new Set(keys).size).toBe(5);
      if (filter === 'gta6') expect(set.categories.every((c) => c.era === 'gta6')).toBe(true);
      const fresh = keys.filter((k) => !seenKeys.has(k));
      if (unseen.size >= 5) {
        expect(set.reshuffled, `set ${i + 1} (${filter}) should be all fresh`).toBe(false);
        expect(fresh).toHaveLength(5);
      } else {
        // Honest exhaustion: every remaining unseen class is used, the rest are disclosed repeats.
        sawExhaustion = true;
        expect(set.reshuffled).toBe(true);
        expect(new Set(fresh)).toEqual(unseen);
        expect(set.freshCount).toBe(unseen.size);
      }
      for (const [j, c] of set.categories.entries()) {
        seenKeys.add(keys[j]);
        if (!dealt.includes(c.id)) dealt.push(c.id);
      }
    }
    expect(dealt.length).toBeGreaterThanOrEqual(sawExhaustion ? 20 : 30);
    // History persisted as raw served ids only; nothing deleted, no new columns.
    const rows = db.db.prepare('SELECT category_id FROM infinite_seen WHERE user_id = ?').all('p1') as { category_id: string }[];
    expect(new Set(rows.map((r) => r.category_id))).toEqual(new Set(dealt));
    const cols = (db.db.prepare('PRAGMA table_info(infinite_seen)').all() as { name: string }[]).map((c) => c.name);
    expect(cols).toEqual(['user_id', 'category_id', 'seen_at']);
    db.close();
  });

  it('simultaneous requests for one player commit disjoint sets (compare-and-swap, real SQLite transactions)', async () => {
    const { d1 } = openDb();
    addPlayer(d1, 'p2');
    const sets = await Promise.all([1, 2, 3, 4].map(() => deal(d1, 'p2', 'all', TODAY)));
    const all = sets.flatMap((s) => s.categories.map((c) => c.id));
    expect(new Set(all).size).toBe(20);
    expect(new Set(sets.map((s) => s.number))).toEqual(new Set([1, 2, 3, 4]));
    const dealtCount = (d1.db.prepare('SELECT dealt FROM infinite_sets WHERE user_id = ?').get('p2') as { dealt: number }).dealt;
    expect(dealtCount).toBe(4);
    d1.close();
  });

  it('never deals a reserved upcoming daily category, and keeps other players separate', async () => {
    const today = '2026-12-05';
    const reserved = dailyReservedIds(today);
    expect(reserved.size).toBeGreaterThan(0);
    const { d1 } = openDb();
    addPlayer(d1, 'p3');
    addPlayer(d1, 'p4');
    const p3: string[] = [];
    for (let i = 0; i < 12; i++) {
      const set = await deal(d1, 'p3', 'all', today);
      for (const c of set.categories) expect(reserved.has(c.id), `${c.id} is reserved for the daily`).toBe(false);
      if (set.reshuffled) break;
      p3.push(...set.categories.map((c) => c.id));
    }
    expect(new Set(p3).size).toBe(p3.length);
    const other = await deal(d1, 'p4', 'all', today);
    expect(other.freshCount).toBe(5); // p3's history does not consume p4's pool
    d1.close();
  });

  it('reports exhaustion honestly: fresh first, disclosed repeats, anonymous counter, history kept', async () => {
    const { d1 } = openDb();
    addPlayer(d1, 'p5');
    let exhausted: InfiniteSet | null = null;
    const before: string[] = [];
    for (let i = 0; i < 40 && !exhausted; i++) {
      const set = await deal(d1, 'p5', 'gta6', TODAY);
      if (set.reshuffled) exhausted = set;
      else before.push(...set.categories.map((c) => c.id));
    }
    expect(exhausted).not.toBeNull();
    expect(new Set(before).size).toBe(before.length);
    const fresh = exhausted!.categories.filter((c) => !before.includes(c.id));
    expect(exhausted!.freshCount).toBe(fresh.length);
    const counter = d1.db.prepare("SELECT count FROM play_counters WHERE kind = 'infinite-exhausted-gta6'").get() as { count: number };
    expect(counter.count).toBe(1);
    const html = renderInfiniteScreen({
      filter: 'gta6', best: { bestSetScore: 0, bestSetStars: 0, setsPlayed: 0, totalPoints: 0, totalStars: 0 },
      set: exhausted!, edition: { id: 'x', categories: exhausted!.categories } as Edition,
      run: { phase: 'intro' } as never, muted: true, loading: false, error: '', notice: '', shareStatus: '',
    });
    const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toMatch(/repeat/i);
    expect(text).not.toMatch(/never repeat|new ones (arrive|are added)/i);
    const rows = (d1.db.prepare('SELECT COUNT(*) AS n FROM infinite_seen WHERE user_id = ?').get('p5') as { n: number }).n;
    expect(rows).toBe(new Set([...before, ...exhausted!.categories.map((c) => c.id)]).size);
    d1.close();
  });
});

describe('player-facing disclosure', () => {
  it('daily intro and rounds mark replays; a fresh day shows no notice', () => {
    let replayDay: Edition | null = null;
    for (let i = 0; i < 30 && !replayDay; i++) {
      const ed = buildDailyEdition(addDaysIso(SCHEDULE_V3_FROM, i));
      if (ed.replays?.length) replayDay = ed;
    }
    expect(replayDay).not.toBeNull();
    const intro = renderIntroScreen(replayDay!, 'all', false, true, createEmptyStats());
    expect(intro).toContain('data-testid="daily-replays"');
    expect(intro).toMatch(new RegExp(`${replayDay!.replays!.length} of today's 5 categories already ran`));
    const idx = replayDay!.categories.findIndex((c) => replayDay!.replays!.includes(c.id));
    const round = renderRoundScreen({
      edition: replayDay!, muted: true, resumedOnLoad: false,
      run: { v: 1, editionId: replayDay!.id, phase: 'answering', roundIndex: idx, deadline: Date.now() + 20000, frozenRemainingMs: 20000, lastGuess: '', rounds: [] },
    } as never);
    expect(round).toContain('data-testid="replay-tag"');
    const fresh = renderIntroScreen(buildDailyEdition('2026-12-03'), 'all', false, true, createEmptyStats());
    expect(fresh).not.toContain('daily-replays');
    expect(fresh).not.toContain('replay-tag');
  });
});
