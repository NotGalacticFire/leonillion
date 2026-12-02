import type { Answer, Category } from '../src/types.ts';
import { ALL_CATEGORIES } from '../src/data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../src/data/categories/infinite.ts';
import type { PoolEntry } from '../src/game/infinitePool.ts';
import type { Env } from './lib.ts';

/** Every hand-written category bundled with the game (daily bank + Infinite-only). */
export const STATIC_CATEGORIES: Category[] = [...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES];
const staticById = new Map(STATIC_CATEGORIES.map((c) => [c.id, c]));

export function isStaticCategory(id: string): boolean {
  return staticById.has(id);
}

/** Categories in the Infinite rotation: all bundled ones plus published AI ones. */
export async function loadInfinitePool(env: Env): Promise<PoolEntry[]> {
  const { results } = await env.DB.prepare(
    "SELECT id, era FROM ai_categories WHERE status = 'published'"
  ).all<{ id: string; era: 'gta6' | 'series' }>();
  return [...STATIC_CATEGORIES.map((c) => ({ id: c.id, era: c.era })), ...results];
}

export async function loadExtraAnswers(env: Env, ids: string[]): Promise<Map<string, Answer[]>> {
  const map = new Map<string, Answer[]>();
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(',');
  const { results } = await env.DB.prepare(
    `SELECT category_id, json FROM ai_extra_answers WHERE category_id IN (${placeholders}) ORDER BY created_at`
  )
    .bind(...ids)
    .all<{ category_id: string; json: string }>();
  for (const row of results) {
    const list = map.get(row.category_id) ?? [];
    list.push(JSON.parse(row.json) as Answer);
    map.set(row.category_id, list);
  }
  return map;
}

/**
 * Full categories by id (bundled or AI), with referee-accepted extra answers merged in.
 * `includeExtras` is false for daily play, whose scoring must stay frozen.
 */
export async function loadCategories(
  env: Env,
  ids: string[],
  opts: { includeExtras: boolean; includeRemoved?: boolean } = { includeExtras: true }
): Promise<Map<string, Category>> {
  const out = new Map<string, Category>();
  const aiIds: string[] = [];
  for (const id of ids) {
    const c = staticById.get(id);
    if (c) out.set(id, c);
    else aiIds.push(id);
  }
  if (aiIds.length) {
    const placeholders = aiIds.map(() => '?').join(',');
    const statusClause = opts.includeRemoved ? '' : " AND status = 'published'";
    const { results } = await env.DB.prepare(
      `SELECT id, json FROM ai_categories WHERE id IN (${placeholders})${statusClause}`
    )
      .bind(...aiIds)
      .all<{ id: string; json: string }>();
    for (const row of results) out.set(row.id, JSON.parse(row.json) as Category);
  }
  if (opts.includeExtras) {
    const extras = await loadExtraAnswers(env, [...out.keys()]);
    for (const [id, answers] of extras) {
      const base = out.get(id)!;
      const known = new Set(base.answers.map((a) => a.id));
      out.set(id, { ...base, answers: [...base.answers, ...answers.filter((a) => !known.has(a.id))] });
    }
  }
  return out;
}
