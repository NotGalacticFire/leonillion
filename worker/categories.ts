import type { Answer, Category } from '../src/types.ts';
import { ALL_CATEGORIES, BUNDLED_IDENTITY_ORDER } from '../src/data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../src/data/categories/infinite.ts';
import type { PoolEntry } from '../src/game/infinitePool.ts';
import { type CatalogIdentity, type IdentitySource, buildCatalogIdentity } from '../src/game/catalogIdentity.ts';
import type { Env } from './lib.ts';

/** Every hand-written category bundled with the game (daily bank + Infinite-only). */
export const STATIC_CATEGORIES: Category[] = [...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES];
const staticById = new Map(STATIC_CATEGORIES.map((c) => [c.id, c]));

export function isStaticCategory(id: string): boolean {
  return staticById.has(id);
}

/** Per database binding, so separate D1 bindings (or test databases) never share an index. */
const identityCache = new WeakMap<object, { fingerprint: string; identity: CatalogIdentity }>();

/**
 * Canonical category identity over every bundled row plus EVERY AI row (any status, so a removed
 * row still matches history), in catalog order: bundled launch rows, imports, Infinite-only, then AI
 * rows oldest first. Only prompts and answer names/aliases are read (not reveals). Cached per Worker
 * isolate until the AI catalog changes (row count or newest created_at).
 */
export async function loadCatalogIdentity(env: Env): Promise<CatalogIdentity> {
  const fp = await env.DB.prepare(
    'SELECT COUNT(*) AS n, COALESCE(MAX(created_at), 0) AS m FROM ai_categories'
  ).first<{ n: number; m: number }>();
  const fingerprint = `${fp?.n ?? 0}:${fp?.m ?? 0}`;
  const cached = identityCache.get(env.DB);
  if (cached?.fingerprint === fingerprint) return cached.identity;
  const { results } = await env.DB.prepare(
    `SELECT c.id AS id, json_extract(c.json, '$.prompt') AS prompt,
       (SELECT json_group_array(json_object('name', json_extract(a.value, '$.name'),
                 'aliases', json(COALESCE(json_extract(a.value, '$.aliases'), '[]'))))
          FROM json_each(c.json, '$.answers') AS a) AS answers
     FROM ai_categories AS c ORDER BY c.created_at, c.id`
  ).all<{ id: string; prompt: string | null; answers: string | null }>();
  const ai: IdentitySource[] = results.map((r) => {
    let answers: IdentitySource['answers'] = [];
    try {
      const parsed = JSON.parse(r.answers ?? '[]');
      if (Array.isArray(parsed)) answers = parsed.filter((a) => a && typeof a.name === 'string');
    } catch {
      answers = [];
    }
    return { id: r.id, prompt: r.prompt, answers };
  });
  const identity = buildCatalogIdentity([...BUNDLED_IDENTITY_ORDER, ...ai]);
  identityCache.set(env.DB, { fingerprint, identity });
  return identity;
}

/** Categories in the Infinite rotation: all bundled ones plus published AI ones, with canonical keys. */
export async function loadInfinitePool(env: Env): Promise<PoolEntry[]> {
  const { results } = await env.DB.prepare(
    "SELECT id, era FROM ai_categories WHERE status = 'published' ORDER BY created_at, id"
  ).all<{ id: string; era: 'gta6' | 'series' }>();
  const identity = await loadCatalogIdentity(env);
  return [...STATIC_CATEGORIES.map((c) => ({ id: c.id, era: c.era })), ...results].map((c) => ({
    ...c,
    canonical: identity.canonical(c.id),
  }));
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
