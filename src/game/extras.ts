/**
 * Answers the AI referee accepted that aren't in the bundled lists ("extras").
 * They're merged into the shared category objects, so matching, scoring, reveals and
 * friend-challenge links all see them. Cached locally so they apply instantly on load.
 */
import type { Answer, Category } from '../types.ts';
import { ALL_CATEGORIES } from '../data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../data/categories/infinite.ts';
import { invalidateIndex } from './match.ts';

const CACHE_KEY = 'leonillion:v3:extras';
const byId = new Map<string, Category>([...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES].map((c) => [c.id, c]));

function isAnswer(a: unknown): a is Answer {
  const x = a as Answer;
  return Boolean(x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.tier === 'string');
}

/** Merge extras into the bundled categories. Returns true if anything new was added. */
export function applyExtraAnswers(extras: Record<string, Answer[]>): boolean {
  let changed = false;
  for (const [categoryId, answers] of Object.entries(extras)) {
    const cat = byId.get(categoryId);
    if (!cat || !Array.isArray(answers)) continue;
    for (const answer of answers) {
      if (!isAnswer(answer) || cat.answers.some((a) => a.id === answer.id)) continue;
      cat.answers.push({ ...answer, aliases: Array.isArray(answer.aliases) ? answer.aliases : [] });
      changed = true;
    }
    if (changed) invalidateIndex(cat);
  }
  return changed;
}

function readCache(): Record<string, Answer[]> {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, Answer[]>) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(extras: Record<string, Answer[]>): void {
  const cache = readCache();
  for (const [id, answers] of Object.entries(extras)) {
    const known = cache[id] ?? [];
    cache[id] = [...known, ...answers.filter((a) => !known.some((k) => k.id === a.id))];
  }
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: extras still apply for this session
  }
}

export function loadCachedExtras(): void {
  applyExtraAnswers(readCache());
}

/** Record an answer the referee just accepted for this player. */
export function rememberExtraAnswer(categoryId: string, answer: Answer): void {
  applyExtraAnswers({ [categoryId]: [answer] });
  writeCache({ [categoryId]: [answer] });
}

/** Fetch the latest extras for these categories. Returns true if anything new arrived. Never throws. */
export async function fetchExtras(categoryIds: string[]): Promise<boolean> {
  const ids = [...new Set(categoryIds)].filter((id) => byId.has(id)).slice(0, 20);
  if (ids.length === 0) return false;
  try {
    const res = await fetch(`/api/extras?ids=${encodeURIComponent(ids.join(','))}`);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) return false;
    const { extras } = (await res.json()) as { extras: Record<string, Answer[]> };
    if (!extras || typeof extras !== 'object') return false;
    writeCache(extras);
    return applyExtraAnswers(extras);
  } catch {
    return false;
  }
}
