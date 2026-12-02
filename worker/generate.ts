import type { Answer, Category, CategoryEra, OutOfScopeRule, Tier } from '../src/types.ts';
import { normalizeKey } from '../src/game/normalize.ts';
import { validateCategory } from '../src/game/validate.ts';
import { STATIC_CATEGORIES } from './categories.ts';
import { AiUnavailable, geminiJsonFallback } from './gemini.ts';
import { type Env, nowSec } from './lib.ts';
import { GAME_PAGE_SUFFIXES, fetchSourceTexts, findListPages, wikiUrl } from './sources.ts';

const DEFAULT_WRITER_MODEL = 'gemini-3.8-flash,gemini-4-hydrogen,gemini-3.6-flash,gemini-3.5-flash-lite';
const DEFAULT_CHECKER_MODEL = 'gemini-3.5-flash-lite,gemini-3.1-flash-lite';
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

You are given the text of a GTA wiki page. Build the category ONLY from facts in that text:
every answer must appear in it, and every reveal must be a fact stated in it.

CLOSED SET RULE (most important): the scope must be narrow enough that the page lists EVERY member,
and your answers must include ALL of them. If the page has more than 25 of something, narrow it to
one sub-group the page lists completely (one radio station's DJs, one weapon class, one gang's
members, one chapter, one county's towns). Never write "any X in GTA VI" for a big group.
Avoid story spoilers: no mission names from late in the story, endings, deaths or twists.
Avoid mechanics/UI trivia and categories whose answers are generic words.

Requirements:
- A closed, well-documented set of 8 to 25 answers that fans can name several of from memory.
  Avoid huge sets (all cars, all missions) and anything you are not certain about.
- prompt starts "Name a/an", ends with a period, under 80 characters. label is 2-4 words.
- scope: one sentence saying exactly what counts.
- sources: the wiki page URL you were given.
- Every answer: kebab-case id, official name, aliases players would type (first names, surnames,
  nicknames, short forms, numbers as words/digits), tier, and a reveal: one surprising, TRUE,
  specific fact under 160 characters. No two answers may share a name or alias.
- Tiers: at least one familiar and at least one deep-cut or legendary; roughly 30% familiar,
  30% fan-pick, 25% deep-cut, 15% legendary.
- missRevealId: the id of a fun, memorable answer to show when a player misses.
- outOfScope (optional): near-miss wrong answers players will try, with a friendly reason.`;
}

const CHECKER_SYSTEM = `You fact-check Grand Theft Auto trivia against the reference text provided.
Be strict and rely ONLY on the reference text, not memory:
- An answer is valid only if the reference text shows it is a correct answer to the prompt within
  the scope. If the text doesn't mention it, it is not valid.
- reveal_ok is true only if the reference text supports the fact. Otherwise set reveal_ok false and
  give better_reveal: a short, specific fact taken from the text (or "" if there is none).
- missing: EVERY answer the text shows belongs to the scope but the list lacks (list up to 15).
  Be thorough: a category is only fair if it lists every valid answer.
- prompt_ok is false if the prompt is wrong, ambiguous, or not a closed set according to the text.`;

const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    prompt_ok: { type: 'boolean' },
    prompt_issue: { type: 'string' },
    answers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          valid: { type: 'boolean' },
          reveal_ok: { type: 'boolean' },
          better_reveal: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['id', 'valid', 'reveal_ok'],
      },
    },
    missing: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, fact: { type: 'string' } },
        required: ['name', 'fact'],
      },
    },
  },
  required: ['prompt_ok', 'answers', 'missing'],
};

function checkerInput(draft: DraftCategory, sources: { url: string; text: string }[]): string {
  return `CATEGORY TO CHECK:
${JSON.stringify({ prompt: draft.prompt, scope: draft.scope, answers: draft.answers.map((a) => ({ id: a.id, name: a.name, aliases: a.aliases, reveal: a.reveal })) })}

REFERENCE TEXT:
${sources.map((src, i) => `--- Source ${i + 1}: ${src.url}\n${src.text}`).join('\n\n')}`;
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
  for (const m of (report.missing ?? []).slice(0, 3)) {
    const name = clean(m.name, 80);
    const answerId = slug(name);
    const fact = clean(m.fact, 200);
    if (!name || !answerId || !fact || usedIds.has(answerId)) continue;
    usedIds.add(answerId);
    answers.push({ id: answerId, name, aliases: [], tier: 'deep-cut', reveal: fact });
  }
  if ((report.missing ?? []).length > 3) return { error: 'too many missing answers: not a closed set' };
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

/** Largest share of `cat`'s answers that also appear in any one existing category (0..1). */
export function maxAnswerOverlap(cat: Category, existing: Category[]): { ratio: number; with: string } {
  const mine = new Set(cat.answers.map((a) => normalizeKey(a.name)));
  let best = { ratio: 0, with: '' };
  for (const other of existing) {
    if (other.id === cat.id) continue;
    const theirs = new Set(other.answers.flatMap((a) => [normalizeKey(a.name), ...a.aliases.map(normalizeKey)]));
    let shared = 0;
    for (const k of mine) if (theirs.has(k)) shared++;
    const ratio = mine.size ? shared / mine.size : 0;
    if (ratio > best.ratio) best = { ratio, with: other.prompt };
  }
  return best;
}

const MAX_USES_PER_PAGE = 3;
const BIG_PAGE_CHARS = 12_000;

async function existingPrompts(
  env: Env
): Promise<{ keys: Set<string>; list: string[]; usedPages: Map<string, number>; all: Category[] }> {
  const { results } = await env.DB.prepare('SELECT json FROM ai_categories').all<{ json: string }>();
  const ai = results.map((r) => JSON.parse(r.json) as Category);
  const all = [...STATIC_CATEGORIES, ...ai];
  return {
    keys: new Set(all.map((c) => normalizeKey(c.prompt))),
    list: all.map((c) => `- (${c.era}) ${c.prompt}`),
    usedPages: ai.flatMap((c) => c.sources).reduce((m, url) => m.set(url, (m.get(url) ?? 0) + 1), new Map<string, number>()),
    all,
  };
}

/** Pick an unused GTA wiki list page for this era and fetch it. */
/** Pick a GTA wiki list page for this era: unused pages first, then big pages used < 3 times. */
async function pickSourcePage(
  era: CategoryEra,
  usedPages: Map<string, number>
): Promise<{ url: string; title: string; text: string; uses: number } | null> {
  const suffixes = [...GAME_PAGE_SUFFIXES[era]].sort(() => Math.random() - 0.5);
  const titles = [...new Set((await Promise.all(suffixes.slice(0, 3).map(findListPages))).flat())];
  const shuffled = titles.sort(() => Math.random() - 0.5);
  const ordered = [
    ...shuffled.filter((t) => !usedPages.has(wikiUrl(t))),
    ...shuffled.filter((t) => (usedPages.get(wikiUrl(t)) ?? 0) > 0 && (usedPages.get(wikiUrl(t)) ?? 0) < MAX_USES_PER_PAGE),
  ];
  for (const title of ordered.slice(0, 6)) {
    const url = wikiUrl(title);
    const uses = usedPages.get(url) ?? 0;
    const [page] = await fetchSourceTexts([url], 1);
    if (!page || page.text.length < 1500) continue;
    if (uses > 0 && page.text.length < BIG_PAGE_CHARS) continue;
    return { url, title, text: page.text, uses };
  }
  return null;
}

export interface GenerateOutcome {
  created: { id: string; prompt: string; answers: number }[];
  skipped: string[];
}

/** Write, fact-check and publish up to `count` new Infinite categories. */
export async function generateCategories(env: Env, count?: number, onlyEra?: CategoryEra): Promise<GenerateOutcome> {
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
    const era: CategoryEra = onlyEra ?? (outcome.created.length % 3 === 2 ? 'series' : 'gta6');
    try {
      const page = await pickSourcePage(era, existing.usedPages);
      if (!page) {
        outcome.skipped.push(`no unused ${era} wiki list page found`);
        continue;
      }
      existing.usedPages.set(page.url, page.uses + 1);
      const { data: draft, model: writerModel } = await geminiJsonFallback<DraftCategory>(
        env,
        env.AI_WRITER_MODEL || DEFAULT_WRITER_MODEL,
        {
        system: writerSystem(era),
        input: `WIKI PAGE: ${page.title} (${page.url})\n${page.text}\n\nWrite ONE new category from this page.${page.uses > 0 ? ' Other categories already use part of this page, so pick a DIFFERENT slice of it (a different class, group or area) with different answers.' : ''} Do not repeat or overlap these existing prompts:\n${existing.list.join('\n')}`,
        schema: DRAFT_SCHEMA,
        maxOutputTokens: 16384,
        thinkingLevel: 'low',
        timeoutMs: 150_000,
        }
      );
      draft.sources = [page.url];
      if (!draft?.prompt || !Array.isArray(draft.answers)) {
        outcome.skipped.push('writer returned an incomplete category');
        continue;
      }
      if (existing.keys.has(normalizeKey(draft.prompt))) {
        outcome.skipped.push(`duplicate prompt: ${draft.prompt}`);
        continue;
      }
      const sources = [{ url: page.url, text: page.text }];
      const { data: report, model: checkerModel } = await geminiJsonFallback<CheckReport>(
        env,
        env.AI_CHECKER_MODEL || DEFAULT_CHECKER_MODEL,
        {
        system: CHECKER_SYSTEM,
        input: checkerInput(draft, sources),
        schema: CHECK_SCHEMA,
        maxOutputTokens: 16384,
        thinkingLevel: 'low',
        timeoutMs: 120_000,
        }
      );
      const id = `ai-${slug(draft.label || draft.prompt)}-${crypto.randomUUID().slice(0, 4)}`;
      const built = assembleCategory(draft, report, era, id);
      if ('error' in built) {
        outcome.skipped.push(`${draft.prompt}: ${built.error}`);
        continue;
      }
      const cat = built.category;
      const overlap = maxAnswerOverlap(cat, existing.all);
      if (overlap.ratio >= 0.5) {
        outcome.skipped.push(`${cat.prompt}: ${Math.round(overlap.ratio * 100)}% of answers repeat "${overlap.with}"`);
        continue;
      }
      await env.DB.prepare(
        `INSERT INTO ai_categories (id, era, prompt_key, json, status, model, check_notes, created_at)
         VALUES (?, ?, ?, ?, 'published', ?, ?, ?)`
      )
        .bind(
          cat.id,
          cat.era,
          normalizeKey(cat.prompt),
          JSON.stringify(cat),
          `${writerModel} + ${checkerModel}`,
          JSON.stringify(report).slice(0, 8000),
          nowSec()
        )
        .run();
      existing.keys.add(normalizeKey(cat.prompt));
      existing.list.push(`- (${cat.era}) ${cat.prompt}`);
      existing.all.push(cat);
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
