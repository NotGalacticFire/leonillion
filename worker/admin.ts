import type { Category } from '../src/types.ts';
import { getSessionUser, type User } from './auth.ts';
import { generateCategories } from './generate.ts';
import { type Env, HttpError, json, readJson } from './lib.ts';

export async function requireAdmin(env: Env, req: Request): Promise<User> {
  const user = await getSessionUser(env, req);
  const allowed = (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!user || !allowed.includes(user.email.toLowerCase())) throw new HttpError(404, 'Not found');
  return user;
}

/** GET /api/admin/overview: AI categories, AI-accepted answers and today's AI usage. */
export async function adminOverview(env: Env): Promise<Response> {
  const { results: cats } = await env.DB.prepare(
    'SELECT id, era, status, json, model, created_at FROM ai_categories ORDER BY created_at DESC LIMIT 300'
  ).all<{ id: string; era: string; status: string; json: string; model: string | null; created_at: number }>();
  const { results: extras } = await env.DB.prepare(
    'SELECT category_id, answer_id, json, created_at FROM ai_extra_answers ORDER BY created_at DESC LIMIT 300'
  ).all<{ category_id: string; answer_id: string; json: string; created_at: number }>();
  const { results: usage } = await env.DB.prepare(
    "SELECT kind, count FROM ai_usage WHERE day = ? AND kind IN ('judge', 'generate')"
  )
    .bind(new Date().toISOString().slice(0, 10))
    .all<{ kind: string; count: number }>();
  const weekAgo = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);
  const { results: counters } = await env.DB.prepare(
    'SELECT day, kind, count FROM play_counters WHERE day >= ? ORDER BY day DESC'
  )
    .bind(weekAgo)
    .all<{ day: string; kind: string; count: number }>();
  const nowS = Math.floor(Date.now() / 1000);
  const totals = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM users'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at > ?').bind(nowS - 86_400),
    env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at > ?').bind(nowS - 7 * 86_400),
    env.DB.prepare(
      "SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS cents FROM purchases WHERE refunded_at IS NULL AND id NOT LIKE 'dev_%'"
    ),
    env.DB.prepare('SELECT COUNT(*) AS n FROM purchases WHERE refunded_at IS NOT NULL'),
    env.DB.prepare('SELECT COALESCE(SUM(dealt), 0) AS n FROM infinite_sets'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM ai_extra_answers'),
  ]);
  const first = <T>(i: number) => (totals[i].results[0] ?? {}) as T;
  const stats = {
    users: first<{ n: number }>(0).n,
    newUsers24h: first<{ n: number }>(1).n,
    newUsers7d: first<{ n: number }>(2).n,
    purchases: first<{ n: number }>(3).n,
    revenueCents: first<{ cents: number }>(3).cents,
    refunds: first<{ n: number }>(4).n,
    infiniteSetsDealt: first<{ n: number }>(5).n,
    refereeAddedAnswers: first<{ n: number }>(6).n,
    last7Days: counters,
  };

  return json({
    stats,
    categories: cats.map((c) => ({ ...c, category: JSON.parse(c.json) as Category, json: undefined })),
    extraAnswers: extras.map((e) => ({ ...e, answer: JSON.parse(e.json), json: undefined })),
    usageToday: Object.fromEntries(usage.map((u) => [u.kind, u.count])),
    aiConfigured: Boolean(env.GEMINI_API_KEY),
  });
}

/** POST /api/admin/category-status {id, status: 'published' | 'removed'} */
export async function adminSetCategoryStatus(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ id?: unknown; status?: unknown }>(req);
  if (typeof body.id !== 'string' || (body.status !== 'published' && body.status !== 'removed')) {
    throw new HttpError(400, 'Bad request');
  }
  await env.DB.prepare('UPDATE ai_categories SET status = ? WHERE id = ?').bind(body.status, body.id).run();
  return json({ ok: true });
}

/** POST /api/admin/delete-answer {categoryId, answerId}: removes an AI-accepted answer. */
export async function adminDeleteAnswer(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ categoryId?: unknown; answerId?: unknown }>(req);
  if (typeof body.categoryId !== 'string' || typeof body.answerId !== 'string') {
    throw new HttpError(400, 'Bad request');
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM ai_extra_answers WHERE category_id = ? AND answer_id = ?').bind(
      body.categoryId,
      body.answerId
    ),
    // Forget cached "new" verdicts for this category so the referee re-judges those guesses.
    env.DB.prepare("DELETE FROM judge_cache WHERE category_id = ? AND verdict LIKE '%\"new\"%'").bind(
      body.categoryId
    ),
  ]);
  return json({ ok: true });
}

/** POST /api/admin/generate {count}: run the AI writer now instead of waiting for the cron. */
export async function adminGenerate(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ count?: unknown; era?: unknown }>(req);
  const count = Math.max(1, Math.min(10, Number(body.count) || 1));
  const era = body.era === 'gta6' || body.era === 'series' ? body.era : undefined;
  return json(await generateCategories(env, count, era));
}
