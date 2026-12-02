import type { InfiniteFilter, InfiniteSet } from '../src/types.ts';
import { SET_SIZE, pickSet, poolForFilter } from '../src/game/infinitePool.ts';
import { addDaysIso, buildDailyEdition, buildViDailyEdition } from '../src/data/editions/index.ts';

/** Categories in the daily dispatches around today (any time zone), dealt last in Infinite. */
function recentDailyIds(): Set<string> {
  const today = new Date().toISOString().slice(0, 10);
  const ids = new Set<string>();
  for (let back = -1; back <= 3; back++) {
    const day = addDaysIso(today, -back);
    for (const c of [...buildDailyEdition(day).categories, ...buildViDailyEdition(day).categories]) ids.add(c.id);
  }
  return ids;
}
import type { User } from './auth.ts';
import { loadCategories, loadInfinitePool } from './categories.ts';
import { type Env, HttpError, json, nowSec, readJson } from './lib.ts';
import { hasInfinite } from './stripe.ts';

/** POST /api/infinite/set {filter} -> a fresh set of 5 categories the player hasn't seen. */
export async function dealInfiniteSet(env: Env, req: Request, user: User): Promise<Response> {
  if (!(await hasInfinite(env, user.id))) throw new HttpError(403, 'Unlock Infinite Mode first.');
  const body = await readJson<{ filter?: unknown }>(req);
  const filter: InfiniteFilter = body.filter === 'all' ? 'all' : 'gta6';

  const pool = await loadInfinitePool(env);
  if (poolForFilter(pool, filter).length < SET_SIZE) {
    throw new HttpError(503, 'Not enough categories in this pool yet. Try All GTA.');
  }

  const { results: seenRows } = await env.DB.prepare(
    'SELECT category_id FROM infinite_seen WHERE user_id = ? ORDER BY seen_at, category_id'
  )
    .bind(user.id)
    .all<{ category_id: string }>();
  const seenOrder = seenRows.map((r) => r.category_id);

  const { ids, reshuffled } = pickSet(pool, seenOrder, filter, Math.random, SET_SIZE, recentDailyIds());
  const categories = await loadCategories(env, ids, { includeExtras: true });
  const ordered = ids.map((id) => categories.get(id)).filter((c) => c !== undefined);
  if (ordered.length < SET_SIZE) throw new HttpError(500, 'Could not deal a full set. Try again.');

  const now = nowSec();
  const stmts: D1PreparedStatement[] = [];
  if (reshuffled) {
    // Start this pool over: forget what was seen in it (keeps history for the other pool).
    const poolIds = poolForFilter(pool, filter).map((c) => c.id);
    for (let i = 0; i < poolIds.length; i += 90) {
      const chunk = poolIds.slice(i, i + 90);
      stmts.push(
        env.DB.prepare(
          `DELETE FROM infinite_seen WHERE user_id = ? AND category_id IN (${chunk.map(() => '?').join(',')})`
        ).bind(user.id, ...chunk)
      );
    }
  }
  ids.forEach((id, i) => {
    stmts.push(
      env.DB.prepare(
        'INSERT OR REPLACE INTO infinite_seen (user_id, category_id, seen_at) VALUES (?, ?, ?)'
      ).bind(user.id, id, now + i)
    );
  });
  stmts.push(
    env.DB.prepare(
      'INSERT INTO infinite_sets (user_id, dealt) VALUES (?, 1) ON CONFLICT(user_id) DO UPDATE SET dealt = dealt + 1'
    ).bind(user.id)
  );
  await env.DB.batch(stmts);
  const counter = await env.DB.prepare('SELECT dealt FROM infinite_sets WHERE user_id = ?')
    .bind(user.id)
    .first<{ dealt: number }>();

  const set: InfiniteSet = {
    id: crypto.randomUUID().slice(0, 8),
    filter,
    number: counter?.dealt ?? 1,
    categories: ordered,
    reshuffled,
  };
  return json({ set });
}
