import type { Answer, Category, CategoryEra, OutOfScopeRule, Tier } from '../src/types.ts';
import { normalizeKey } from '../src/game/normalize.ts';
import { validateCategory } from '../src/game/validate.ts';
import { STATIC_CATEGORIES } from './categories.ts';
import { AiUnavailable, geminiJson } from './gemini.ts';
import { type Env, nowSec } from './lib.ts';

const DEFAULT_WRITER_MODEL = 'gemini-3.8-flash';
const DEFAULT_CHECKER_MODEL = 'gemini-2.5-flash-lite';
const DEFAULT_PER_DAY = 3;
const MIN_ANSWERS = 8;
const TIERS: Tier[] = ['familiar', 'fan-pick', 'deep-cut', 'legendary'];

interface DraftCategory {
  label: string;
  prompt: string;
  scope: string;
  sources: string[];
  missRevealId: string;
  answers: { id: string; name: string; aliases: string[]; tier: string; reveal: string }[];
  outOfScope?: { match: string[]; message: string }[];
}

interface CheckReport {
  prompt_ok: boolean;
  prompt_issue?: string;
  answers: { id: string; valid: boolean; reveal_ok?: boolean; better_reveal?: string; note?: string }[];
  missing?: { name: string; fact?: string }[];
}

const DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    label: { type: 'string' },
    prompt: { type: 'string' },
    scope: { type: 'string' },
    sources: { type: 'array', items: { type: 'string' } },
    missRevealId: { type: 'string' },
    answers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          aliases: { type: 'array', items: { type: 'string' } },
          tier: { type: 'string', enum: TIERS },
          reveal: { type: 'string' },
        },
        required: ['id', 'name', 'aliases', 'tier', 'reveal'],
      },
    },
    outOfScope: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          match: { type: 'array', items: { type: 'string' } },
          message: { type: 'string' },
        },
        required: ['match', 'message'],
      },
    },
  },
  required: ['label', 'prompt', 'scope', 'sources', 'missRevealId', 'answers'],
};

function writerSystem(era: CategoryEra): string {
  const focus =
    era === 'gta6'
      ? 'Write a category about GRAND THEFT AUTO VI only (Leonida, Vice City, its characters, places, businesses, radio, vehicles, activities). Use only facts from Rockstar\'s official material or the released game, never leaks or rumours.'
      : 'Write a category about any GTA game except GTA VI: GTA III, Vice City, San Andreas, Liberty City Stories, Vice City Stories, GTA IV and its episodes, Chinatown Wars, GTA V or GTA Online.';
  return `You write trivia categories for Leonillion, a Grand Theft Auto trivia game.
Each round shows one prompt and the player has 20 seconds to type ONE answer. Rarer valid
answers score more: familiar (most fans say it first), fan-pick, deep-cut (only dedicated
players remember it), legendary (the deepest answer). Any answer missing from your list is
marked wrong, so the category must be a CLOSED set and your list must contain EVERY valid answer.

${focus}

Requirements:
- A closed, well-documented set of 8 to 25 answers that fans can name several of from memory.
  Avoid huge sets (all cars, all missions) and anything you are not certain about.
- prompt starts "Name a/an", ends with a period, under 80 characters. label is 2-4 words.
- scope: one sentence saying exactly what counts.
- sources: 1-3 URLs (gta.fandom.com, Wikipedia or rockstargames.com) that list the answers.
- Every answer: kebab-case id, official name, aliases players would type (first names, surnames,
  nicknames, short forms, numbers as words/digits), tier, and a reveal: one surprising, TRUE,
  specific fact under 160 characters. No two answers may share a name or alias.
- Tiers: at least one familiar and at least one deep-cut or legendary; roughly 30% familiar,
  30% fan-pick, 25% deep-cut, 15% legendary.
- missRevealId: the id of a fun, memorable answer to show when a player misses.
- outOfScope (optional): near-miss wrong answers players will try, with a friendly reason.`;
}

const CHECKER_SYSTEM = `You fact-check Grand Theft Auto trivia using Google Search (prefer the GTA wiki
at gta.fandom.com and Wikipedia). Be strict: an answer is valid only if search confirms it is a
correct answer to the prompt within the stated scope. Reply with JSON only, no prose.`;

function checkerInput(draft: DraftCategory): string {
  return `Check this trivia category.
${JSON.stringify({ prompt: draft.prompt, scope: draft.scope, answers: draft.answers.map((a) => ({ id: a.id, name: a.name, reveal: a.reveal })) })}

Return exactly this JSON shape:
{"prompt_ok": true|false, "prompt_issue": "why, if not ok",
 "answers": [{"id": "...", "valid": true|false, "reveal_ok": true|false,
              "better_reveal": "a corrected true fact if reveal_ok is false", "note": "short reason"}],
 "missing": [{"name": "a valid answer the list is missing", "fact": "one true fact about it"}]}
prompt_ok is false if the prompt is factually wrong, ambiguous, or not a closed set.`;
}

function slug(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

/** Combine the draft and the fact-check into a final category, or explain why not. */
export function assembleCategory(
  draft: DraftCategory,
  report: CheckReport,
  era: CategoryEra,
  id: string
): { category: Category } | { error: string } {
  if (!report.prompt_ok) return { error: `prompt rejected: ${clean(report.prompt_issue, 200) || 'no reason'}` };

  const checks = new Map((report.answers ?? []).map((c) => [c.id, c]));
  const answers: Answer[] = [];
  const usedIds = new Set<string>();
  for (const a of draft.answers ?? []) {
    const check = checks.get(a.id);
    if (!check || check.valid !== true) continue;
    const answerId = slug(a.id || a.name);
    if (!answerId || usedIds.has(answerId)) continue;
    let reveal = clean(a.reveal, 200);
    if (check.reveal_ok === false) reveal = clean(check.better_reveal, 200);
    if (!reveal) continue;
    usedIds.add(answerId);
    answers.push({
      id: answerId,
      name: clean(a.name, 80),
      aliases: (Array.isArray(a.aliases) ? a.aliases : []).map((x) => clean(x, 60)).filter(Boolean).slice(0, 8),
      tier: (TIERS.includes(a.tier as Tier) ? a.tier : 'fan-pick') as Tier,
      reveal,
    });
  }
  for (const m of (report.missing ?? []).slice(0, 4)) {
    const name = clean(m.name, 80);
    const answerId = slug(name);
    const fact = clean(m.fact, 200);
    if (!name || !answerId || !fact || usedIds.has(answerId)) continue;
    usedIds.add(answerId);
    answers.push({ id: answerId, name, aliases: [], tier: 'deep-cut', reveal: fact });
  }
  if ((report.missing ?? []).length > 4) return { error: 'too many missing answers: not a closed set' };
  if (answers.length < MIN_ANSWERS) return { error: `only ${answers.length} verified answers` };

  // Drop aliases that collide with another answer so the validator doesn't reject the whole thing.
  const owner = new Map<string, string>();
  for (const a of answers) owner.set(normalizeKey(a.name), a.id);
  for (const a of answers) {
    a.aliases = a.aliases.filter((alias) => {
      const k = normalizeKey(alias);
      if (!k || (owner.has(k) && owner.get(k) !== a.id)) return false;
      owner.set(k, a.id);
      return true;
    });
  }

  const missRevealId = usedIds.has(slug(draft.missRevealId))
    ? slug(draft.missRevealId)
    : (answers.find((a) => a.tier === 'legendary' || a.tier === 'deep-cut') ?? answers[answers.length - 1]).id;

  const outOfScope: OutOfScopeRule[] = (draft.outOfScope ?? [])
    .map((r) => ({
      match: (r.match ?? []).map((x) => clean(x, 60)).filter((x) => x && !owner.has(normalizeKey(x))),
      message: clean(r.message, 200),
    }))
    .filter((r) => r.match.length && r.message);

  const category: Category = {
    id,
    era,
    label: clean(draft.label, 40),
    prompt: clean(draft.prompt, 120),
    scope: clean(draft.scope, 240),
    sources: (draft.sources ?? []).map((s) => clean(s, 300)).filter((s) => /^https?:\/\//.test(s)).slice(0, 3),
    missRevealId,
    answers,
    ...(outOfScope.length ? { outOfScope } : {}),
  };
  if (category.sources.length === 0) category.sources = ['https://gta.fandom.com/'];

  const rep = validateCategory(category);
  if (rep.errors.length || rep.warnings.length) return { error: [...rep.errors, ...rep.warnings].join(' ') };
  return { category };
}

async function existingPrompts(env: Env): Promise<{ keys: Set<string>; list: string[] }> {
  const { results } = await env.DB.prepare('SELECT json FROM ai_categories').all<{ json: string }>();
  const all = [...STATIC_CATEGORIES, ...results.map((r) => JSON.parse(r.json) as Category)];
  return {
    keys: new Set(all.map((c) => normalizeKey(c.prompt))),
    list: all.map((c) => `- (${c.era}) ${c.prompt}`),
  };
}

export interface GenerateOutcome {
  created: { id: string; prompt: string; answers: number }[];
  skipped: string[];
}

/** Write, fact-check and publish up to `count` new Infinite categories. */
export async function generateCategories(env: Env, count?: number): Promise<GenerateOutcome> {
  const target = Math.max(0, Math.min(10, count ?? (Number(env.AI_DAILY_CATEGORIES) || DEFAULT_PER_DAY)));
  const outcome: GenerateOutcome = { created: [], skipped: [] };
  if (!env.GEMINI_API_KEY || target === 0) {
    outcome.skipped.push(env.GEMINI_API_KEY ? 'count is 0' : 'GEMINI_API_KEY is not set');
    return outcome;
  }

  const existing = await existingPrompts(env);
  const maxAttempts = target * 2;
  for (let attempt = 0; attempt < maxAttempts && outcome.created.length < target; attempt++) {
    // GTA VI has the smallest pool and the most demand, so 2 of every 3 are GTA VI.
    const era: CategoryEra = outcome.created.length % 3 === 2 ? 'series' : 'gta6';
    try {
      const draft = await geminiJson<DraftCategory>(env, {
        model: env.AI_WRITER_MODEL || DEFAULT_WRITER_MODEL,
        system: writerSystem(era),
        input: `Write ONE new category. Do not repeat or overlap any of these existing prompts:\n${existing.list.join('\n')}`,
        schema: DRAFT_SCHEMA,
        maxOutputTokens: 8192,
        thinkingLevel: 'medium',
        timeoutMs: 120_000,
      });
      if (!draft?.prompt || !Array.isArray(draft.answers)) {
        outcome.skipped.push('writer returned an incomplete category');
        continue;
      }
      if (existing.keys.has(normalizeKey(draft.prompt))) {
        outcome.skipped.push(`duplicate prompt: ${draft.prompt}`);
        continue;
      }
      const report = await geminiJson<CheckReport>(env, {
        model: env.AI_CHECKER_MODEL || DEFAULT_CHECKER_MODEL,
        system: CHECKER_SYSTEM,
        input: checkerInput(draft),
        googleSearch: true,
        maxOutputTokens: 8192,
        timeoutMs: 120_000,
      });
      const id = `ai-${slug(draft.label || draft.prompt)}-${crypto.randomUUID().slice(0, 4)}`;
      const built = assembleCategory(draft, report, era, id);
      if ('error' in built) {
        outcome.skipped.push(`${draft.prompt}: ${built.error}`);
        continue;
      }
      const cat = built.category;
      await env.DB.prepare(
        `INSERT INTO ai_categories (id, era, prompt_key, json, status, model, check_notes, created_at)
         VALUES (?, ?, ?, ?, 'published', ?, ?, ?)`
      )
        .bind(
          cat.id,
          cat.era,
          normalizeKey(cat.prompt),
          JSON.stringify(cat),
          `${env.AI_WRITER_MODEL || DEFAULT_WRITER_MODEL} + ${env.AI_CHECKER_MODEL || DEFAULT_CHECKER_MODEL}`,
          JSON.stringify(report).slice(0, 8000),
          nowSec()
        )
        .run();
      existing.keys.add(normalizeKey(cat.prompt));
      existing.list.push(`- (${cat.era}) ${cat.prompt}`);
      outcome.created.push({ id: cat.id, prompt: cat.prompt, answers: cat.answers.length });
    } catch (err) {
      if (err instanceof AiUnavailable) {
        outcome.skipped.push(`AI unavailable (${err.reason}): ${err.message}`);
        if (err.reason === 'rate-limited' || err.reason === 'no-key') break;
        continue;
      }
      throw err;
    }
  }
  console.log('AI generation:', JSON.stringify(outcome));
  return outcome;
}
