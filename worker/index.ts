import {
  type SyncedStats,
  emptyDailyStats,
  emptyInfiniteStats,
  mergeSyncedStats,
  sanitizeDailyStats,
  sanitizeInfiniteStats,
} from '../src/game/statsMerge.ts';
import {
  devLogin,
  emailEnabled,
  finishGoogle,
  getSessionUser,
  googleEnabled,
  logout,
  redeemEmailLink,
  requestEmailLink,
  requireUser,
  startGoogle,
} from './auth.ts';
import { type Env, HttpError, assertSameOrigin, isDevRequest, json, nowSec, readJson } from './lib.ts';
import { confirmCheckout, createCheckout, devFakeCheckout, hasInfinite, stripeWebhook } from './stripe.ts';
import { adminDeleteAnswer, adminGenerate, adminOverview, adminSetCategoryStatus, requireAdmin } from './admin.ts';
import { aiEnabled } from './gemini.ts';
import { generateCategories } from './generate.ts';
import { dealInfiniteSet } from './infinite.ts';
import { judgeGuess } from './judge.ts';
import { loadCategories, loadExtraAnswers } from './categories.ts';

async function loadStats(env: Env, userId: string): Promise<SyncedStats> {
  const row = await env.DB.prepare('SELECT daily_json, infinite_json FROM user_stats WHERE user_id = ?')
    .bind(userId)
    .first<{ daily_json: string; infinite_json: string }>();
  if (!row) return { daily: emptyDailyStats(), infinite: emptyInfiniteStats() };
  return {
    daily: sanitizeDailyStats(JSON.parse(row.daily_json)),
    infinite: sanitizeInfiniteStats(JSON.parse(row.infinite_json)),
  };
}

async function syncStats(env: Env, req: Request, userId: string): Promise<Response> {
  const body = await readJson<{ daily?: unknown; infinite?: unknown }>(req);
  const incoming: SyncedStats = {
    daily: sanitizeDailyStats(body.daily),
    infinite: sanitizeInfiniteStats(body.infinite),
  };
  const merged = mergeSyncedStats(await loadStats(env, userId), incoming);
  await env.DB.prepare(
    `INSERT INTO user_stats (user_id, daily_json, infinite_json, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET daily_json = excluded.daily_json,
       infinite_json = excluded.infinite_json, updated_at = excluded.updated_at`
  )
    .bind(userId, JSON.stringify(merged.daily), JSON.stringify(merged.infinite), nowSec())
    .run();
  return json({ stats: merged });
}

/** GET /api/extras?ids=a,b: answers the referee accepted that aren't in the bundled lists. */
async function extraAnswers(env: Env, req: Request): Promise<Response> {
  const ids = (new URL(req.url).searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9-]{1,80}$/.test(s))
    .slice(0, 20);
  const extras = Object.fromEntries(await loadExtraAnswers(env, ids));
  return json({ extras }, { headers: { 'cache-control': 'public, max-age=60' } });
}

const EVENT_KINDS = new Set([
  'daily-start', 'daily-finish', 'vi-start', 'vi-finish', 'infinite-start', 'infinite-set', 'share', 'challenge-open',
]);

/** POST /api/event {kind}: bump an anonymous counter for today (UTC). */
async function recordEvent(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ kind?: unknown }>(req, 200);
  if (typeof body.kind !== 'string' || !EVENT_KINDS.has(body.kind)) throw new HttpError(400, 'Unknown event');
  await env.DB.prepare(
    `INSERT INTO play_counters (day, kind, count) VALUES (?, ?, 1)
     ON CONFLICT(day, kind) DO UPDATE SET count = count + 1`
  )
    .bind(new Date().toISOString().slice(0, 10), body.kind)
    .run();
  return json({ ok: true });
}

/**
 * POST /api/round {categoryId, answerId|null}: count one finished round (anonymous) and
 * return the category's totals, for "Found by 3% of players".
 */
async function recordRound(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ categoryId?: unknown; answerId?: unknown }>(req, 500);
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId : '';
  const answerId = typeof body.answerId === 'string' ? body.answerId : null;
  if (!/^[a-z0-9-]{1,100}$/.test(categoryId)) throw new HttpError(400, 'Bad category');
  const cat = (await loadCategories(env, [categoryId], { includeExtras: true, includeRemoved: true })).get(categoryId);
  if (!cat) throw new HttpError(404, 'Unknown category');
  const validAnswer = answerId !== null && cat.answers.some((a) => a.id === answerId);
  if (answerId !== null && !validAnswer) throw new HttpError(400, 'Unknown answer');

  const stmts = [
    env.DB.prepare(
      `INSERT INTO category_stats (category_id, plays, correct) VALUES (?, 1, ?)
       ON CONFLICT(category_id) DO UPDATE SET plays = plays + 1, correct = correct + excluded.correct`
    ).bind(categoryId, validAnswer ? 1 : 0),
  ];
  if (validAnswer) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO answer_stats (category_id, answer_id, count) VALUES (?, ?, 1)
         ON CONFLICT(category_id, answer_id) DO UPDATE SET count = count + 1`
      ).bind(categoryId, answerId)
    );
  }
  await env.DB.batch(stmts);
  const totals = await env.DB.prepare('SELECT plays, correct FROM category_stats WHERE category_id = ?')
    .bind(categoryId)
    .first<{ plays: number; correct: number }>();
  const answerRow = validAnswer
    ? await env.DB.prepare('SELECT count FROM answer_stats WHERE category_id = ? AND answer_id = ?')
        .bind(categoryId, answerId)
        .first<{ count: number }>()
    : null;
  return json({
    plays: totals?.plays ?? 1,
    correct: totals?.correct ?? 0,
    answerCount: validAnswer ? (answerRow?.count ?? 1) : null,
  });
}

async function me(env: Env, req: Request): Promise<Response> {
  const user = await getSessionUser(env, req);
  return json({
    user: user ? { email: user.email, name: user.name } : null,
    infiniteUnlocked: user ? await hasInfinite(env, user.id) : false,
    stats: user ? await loadStats(env, user.id) : null,
    providers: { google: googleEnabled(env), email: emailEnabled(env, req) },
    referee: aiEnabled(env),
    dev: isDevRequest(env, req),
  });
}

async function handleApi(env: Env, req: Request, path: string): Promise<Response> {
  const method = req.method;
  // Every POST except Stripe's server-to-server webhook must come from our own pages.
  if (method === 'POST' && path !== '/api/stripe/webhook') assertSameOrigin(env, req);

  if (method === 'GET' && path === '/api/me') return me(env, req);

  if (method === 'GET' && path === '/api/auth/google') return startGoogle(env, req);
  if (method === 'GET' && path === '/api/auth/google/callback') return finishGoogle(env, req);
  if (method === 'POST' && path === '/api/auth/email') return requestEmailLink(env, req);
  if (method === 'POST' && path === '/api/auth/email/redeem') return redeemEmailLink(env, req);
  if (method === 'POST' && path === '/api/auth/logout') return logout(env, req);

  if (method === 'POST' && path === '/api/stats') {
    return syncStats(env, req, (await requireUser(env, req)).id);
  }

  if (method === 'POST' && path === '/api/checkout') {
    return createCheckout(env, req, await requireUser(env, req));
  }
  if (method === 'POST' && path === '/api/checkout/confirm') {
    return confirmCheckout(env, req, await requireUser(env, req));
  }
  if (method === 'POST' && path === '/api/stripe/webhook') return stripeWebhook(env, req);

  if (method === 'POST' && path === '/api/infinite/set') {
    return dealInfiniteSet(env, req, await requireUser(env, req));
  }
  if (method === 'POST' && path === '/api/judge') return judgeGuess(env, req);
  if (method === 'POST' && path === '/api/event') return recordEvent(env, req);
  if (method === 'POST' && path === '/api/round') return recordRound(env, req);
  if (method === 'GET' && path === '/api/extras') return extraAnswers(env, req);

  if (path.startsWith('/api/admin/')) {
    await requireAdmin(env, req);
    if (method === 'GET' && path === '/api/admin/overview') return adminOverview(env);
    if (method === 'POST' && path === '/api/admin/category-status') return adminSetCategoryStatus(env, req);
    if (method === 'POST' && path === '/api/admin/delete-answer') return adminDeleteAnswer(env, req);
    if (method === 'POST' && path === '/api/admin/generate') return adminGenerate(env, req);
  }

  if (method === 'POST' && path === '/api/dev/login') return devLogin(env, req);
  if (method === 'GET' && path === '/api/dev/fake-checkout') {
    return devFakeCheckout(env, req, await requireUser(env, req));
  }

  throw new HttpError(404, 'Not found');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      // Static game files are normally served before the Worker even runs
      // (see run_worker_first in wrangler.jsonc); this is just a fallback.
      return env.ASSETS.fetch(req);
    }
    try {
      return await handleApi(env, req, url.pathname);
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message }, { status: err.status });
      }
      console.error('Unhandled API error', err);
      return json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }
  },

  /** Daily cron (see triggers in wrangler.jsonc): grow the Infinite bank with fact-checked AI categories. */
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(generateCategories(env).then(() => undefined));
  },
} satisfies ExportedHandler<Env>;
