import type { InfiniteFilter, InfiniteSet } from '../src/types.ts';
import { SET_SIZE, pickSet, poolForFilter, withoutReserved, type PoolEntry } from '../src/game/infinitePool.ts';
import { addDaysIso, buildDailyEdition, buildViDailyEdition, dailyReservedIds, getEdition } from '../src/data/editions/index.ts';
import { sanitizeDailyStats } from '../src/game/statsMerge.ts';
import type { CatalogIdentity } from '../src/game/catalogIdentity.ts';

import type { User } from './auth.ts';
import { loadCatalogIdentity, loadCategories, loadInfinitePool } from './categories.ts';
import { type Env, HttpError, json, nowSec, readJson } from './lib.ts';
import { hasInfinite } from './stripe.ts';

/** Categories in the daily dispatches around today (any time zone), dealt last in Infinite (SOFT). */
function recentDailyIds(today: string): Set<string> {
  const ids = new Set<string>();
  for (let back = -1; back <= 3; back++) {
    const day = addDaysIso(today, -back);
    for (const c of [...buildDailyEdition(day).categories, ...buildViDailyEdition(day).categories]) ids.add(c.id);
  }
  return ids;
}

export interface InfiniteStorage {
  loadInfinitePool: typeof loadInfinitePool;
  loadCategories: typeof loadCategories;
  loadIdentity?: (env: Env) => Promise<CatalogIdentity>;
  /** UTC YYYY-MM-DD; injectable for tests. */
  today?: () => string;
}

/**
 * The player's DAILY history, from the stats they already sync to their account (no new data):
 * every category of every daily/GTA VI edition they completed, stamped at that edition's date.
 * Anonymous play only reaches this after the player signs in and their local stats sync.
 */
async function dailyHistory(env: Env, userId: string): Promise<{ id: string; at: number }[]> {
  const row = await env.DB.prepare('SELECT daily_json FROM user_stats WHERE user_id = ?')
    .bind(userId)
    .first<{ daily_json: string }>();
  if (!row) return [];
  let completed: Record<string, unknown>;
  try {
    completed = sanitizeDailyStats(JSON.parse(row.daily_json)).completed;
  } catch {
    return [];
  }
  const out: { id: string; at: number }[] = [];
  for (const editionId of Object.keys(completed)) {
    const edition = getEdition(editionId);
    if (!edition) continue;
    const at = edition.activeFrom ? Date.parse(`${edition.activeFrom}T00:00:00Z`) / 1000 : 0;
    for (const c of edition.categories) out.push({ id: c.id, at });
  }
  return out;
}

/**
 * POST /api/infinite/set {filter} -> five categories this player hasn't seen ANYWHERE.
 *
 * - History is player-wide: Infinite deals (any filter, any set, any device) plus completed daily
 *   and GTA VI dispatches from synced stats, compared by canonical identity, so renamed or
 *   overlapping duplicates count as seen.
 * - Upcoming first daily runs are HARD-reserved (never dealt here first); recent dailies are dealt last.
 * - Concurrency: the deal is committed with a compare-and-swap on the per-player deal counter, so two
 *   simultaneous requests cannot both commit sets built from the same history; the loser re-reads
 *   history (now including the winner's set) and deals again.
 * - Exhaustion: when fewer than five unseen categories remain, the set uses them all, tops up with the
 *   longest-ago seen ones, is flagged (`reshuffled`, `freshCount`) and shown to the player, and an
 *   anonymous `infinite-exhausted` counter is bumped for the admin page. History is never erased.
 */
export async function dealInfiniteSet(
  env: Env,
  req: Request,
  user: User,
  storage: InfiniteStorage = { loadInfinitePool, loadCategories },
  retry = 0
): Promise<Response> {
  if (!(await hasInfinite(env, user.id))) throw new HttpError(403, 'Unlock Infinite Mode first.');
  const body = await readJson<{ filter?: unknown }>(req);
  const filter: InfiniteFilter = body.filter === 'all' ? 'all' : 'gta6';
  const today = storage.today?.() ?? new Date().toISOString().slice(0, 10);

  const identity = await (storage.loadIdentity ?? loadCatalogIdentity)(env);
  const canon = (c: PoolEntry): PoolEntry => ({ ...c, canonical: c.canonical ?? identity.canonical(c.id) });
  const reservedKeys = new Set([...dailyReservedIds(today)].map((id) => identity.canonical(id)));
  const pool = withoutReserved((await storage.loadInfinitePool(env)).map(canon), reservedKeys);
  if (poolForFilter(pool, filter).length < SET_SIZE) {
    throw new HttpError(
      503,
      filter === 'gta6'
        ? 'Not enough GTA VI categories are available right now. Try All GTA.'
        : 'Not enough categories are available right now. Please try again later.'
    );
  }

  // Read revision BEFORE history. Conditional batch writes below reserve one deal;
  // concurrent devices that lose the compare-and-swap retry against retained history.
  const revision = (await env.DB.prepare('SELECT dealt FROM infinite_sets WHERE user_id = ?')
    .bind(user.id).first<{ dealt: number }>())?.dealt ?? 0;
  const { results: seenRows } = await env.DB.prepare(
    'SELECT category_id, seen_at FROM infinite_seen WHERE user_id = ? ORDER BY seen_at, category_id'
  )
    .bind(user.id)
    .all<{ category_id: string; seen_at: number }>();
  const history = [
    ...(await dailyHistory(env, user.id)),
    ...seenRows.map((r) => ({ id: r.category_id, at: r.seen_at })),
  ].sort((a, b) => a.at - b.at);
  // Oldest first; raw ids plus their canonical keys, so any member of a seen class counts as seen.
  const seenOrder = history.flatMap((h) => [h.id, identity.canonical(h.id)]);

  const avoid = new Set([...recentDailyIds(today)].map((id) => identity.canonical(id)));
  const { ids, reshuffled, freshCount } = pickSet(pool, seenOrder, filter, Math.random, SET_SIZE, avoid);
  const categories = await storage.loadCategories(env, ids, { includeExtras: true });
  const ordered = ids.map((id) => categories.get(id)).filter((c) => c !== undefined);
  if (ordered.length < SET_SIZE) throw new HttpError(500, 'Could not deal a full set. Try again.');

  const now = nowSec();
  const guard = 'WHERE COALESCE((SELECT dealt FROM infinite_sets WHERE user_id = ?), 0) = ?';
  const stmts: D1PreparedStatement[] = [];
  // Retain lifetime seen IDs; update recency on repeats, never erase pool knowledge.
  ids.forEach((id, i) => {
    stmts.push(
      env.DB.prepare(
        `INSERT OR REPLACE INTO infinite_seen (user_id, category_id, seen_at) SELECT ?, ?, ? ${guard}`
      ).bind(user.id, id, now + i, user.id, revision)
    );
  });
  if (reshuffled) {
    // Anonymous operator signal (no user id): how often players run out of fresh categories.
    stmts.push(
      env.DB.prepare(
        `INSERT INTO play_counters (day, kind, count) SELECT ?, ?, 1 ${guard}
         ON CONFLICT(day, kind) DO UPDATE SET count = count + 1`
      ).bind(today, `infinite-exhausted-${filter}`, user.id, revision)
    );
  }
  stmts.push(
    env.DB.prepare(
      'INSERT INTO infinite_sets (user_id, dealt) SELECT ?, 1 WHERE COALESCE((SELECT dealt FROM infinite_sets WHERE user_id = ?), 0) = ? ON CONFLICT(user_id) DO UPDATE SET dealt = dealt + 1 WHERE dealt = ?'
    ).bind(user.id, user.id, revision, revision)
  );
  const committed = await env.DB.batch(stmts);
  if (committed.at(-1)?.meta.changes !== 1) {
    if (retry >= 3) throw new HttpError(409, 'Another device is dealing a set. Try again.');
    const again = new Request(req.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ filter }) });
    return dealInfiniteSet(env, again, user, storage, retry + 1);
  }
  const set: InfiniteSet = {
    id: crypto.randomUUID().slice(0, 8),
    filter,
    number: revision + 1,
    categories: ordered,
    reshuffled,
    freshCount: freshCount ?? (reshuffled ? 0 : SET_SIZE),
  };
  return json({ set });
}
