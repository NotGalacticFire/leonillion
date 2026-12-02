import type { Answer, Category } from '../types.ts';
import { normalizeKey, normalizeWords } from './normalize.ts';

export interface CategoryIndex {
  answerKeys: Map<string, Answer>;
  outOfScopeKeys: Map<string, string>;
}

const indexCache = new WeakMap<Category, CategoryIndex>();

/** Call after adding answers to a category so matching picks them up. */
export function invalidateIndex(category: Category): void {
  indexCache.delete(category);
}

export function buildIndex(category: Category): CategoryIndex {
  const cached = indexCache.get(category);
  if (cached) return cached;

  const answerKeys = new Map<string, Answer>();
  for (const answer of category.answers) {
    const primary = normalizeKey(answer.name);
    if (primary) answerKeys.set(primary, answer);
    for (const alias of answer.aliases) {
      const k = normalizeKey(alias);
      if (k) answerKeys.set(k, answer);
    }
  }

  // Words shared by most answers (e.g. "Snapmatic" in "Snapmatic Alligator") are optional:
  // "alligator" should find "Snapmatic Alligator". Only unambiguous short forms are added.
  const shortForms = new Map<string, Answer | null>();
  const shared = sharedWords(category);
  const addShort = (answer: Answer, drop: Set<string>) => {
    const rest = normalizeWords(answer.name).filter((w) => !drop.has(w));
    if (rest.length === 0) return;
    const k = rest.join('');
    if (answerKeys.has(k)) return;
    shortForms.set(k, shortForms.has(k) && shortForms.get(k) !== answer ? null : answer);
  };
  for (const answer of category.answers) {
    for (const word of shared) addShort(answer, new Set([word]));
    if (shared.size > 1) addShort(answer, shared);
  }
  for (const [k, answer] of shortForms) {
    if (answer) answerKeys.set(k, answer);
  }

  const outOfScopeKeys = new Map<string, string>();
  for (const rule of category.outOfScope ?? []) {
    for (const term of rule.match) {
      const k = normalizeKey(term);
      if (k) outOfScopeKeys.set(k, rule.message);
    }
  }

  const idx: CategoryIndex = { answerKeys, outOfScopeKeys };
  indexCache.set(category, idx);
  return idx;
}

/** Words that appear in at least 60% of a category's answer names (min. 3 answers). */
function sharedWords(category: Category): Set<string> {
  const byWord = new Map<string, Answer[]>();
  for (const answer of category.answers) {
    for (const word of new Set(normalizeWords(answer.name))) {
      const list = byWord.get(word) ?? [];
      list.push(answer);
      byWord.set(word, list);
    }
  }
  const out = new Set<string>();
  const n = category.answers.length;
  for (const [word, answers] of byWord) {
    if (n >= 3 && answers.length >= Math.ceil(n * 0.6)) out.add(word);
  }
  return out;
}

/**
 * Optimal String Alignment (restricted Damerau-Levenshtein) distance.
 */
export function osaDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const d: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, d[i - 2][j - 2] + 1);
      }
      d[i][j] = val;
    }
  }
  return d[m][n];
}

export type MatchResult =
  | { kind: 'match'; answer: Answer; fuzzy: boolean }
  | { kind: 'out-of-scope'; message: string }
  | { kind: 'miss' };

export function matchGuess(category: Category, rawGuess: string): MatchResult {
  const key = normalizeKey(rawGuess);
  if (!key) return { kind: 'miss' };

  const { answerKeys, outOfScopeKeys } = buildIndex(category);

  // 1. Exact answer key match
  const exact = answerKeys.get(key);
  if (exact) {
    return { kind: 'match', answer: exact, fuzzy: false };
  }

  // 2. Exact out-of-scope match
  const oosMessage = outOfScopeKeys.get(key);
  if (oosMessage) {
    return { kind: 'out-of-scope', message: oosMessage };
  }

  // 3. Fuzzy match against answer keys only
  const maxDist = key.length >= 9 ? 2 : key.length >= 5 ? 1 : 0;
  if (maxDist === 0) {
    return { kind: 'miss' };
  }

  let bestDist = maxDist + 1;
  const bestAnswers = new Map<string, Answer>();

  for (const [candidateKey, answer] of answerKeys.entries()) {
    // Quick length pruning
    if (Math.abs(candidateKey.length - key.length) > maxDist) continue;
    const dist = osaDistance(key, candidateKey);
    if (dist <= maxDist) {
      if (dist < bestDist) {
        bestDist = dist;
        bestAnswers.clear();
        bestAnswers.set(answer.id, answer);
      } else if (dist === bestDist) {
        bestAnswers.set(answer.id, answer);
      }
    }
  }

  if (bestAnswers.size === 1) {
    const [only] = bestAnswers.values();
    return { kind: 'match', answer: only, fuzzy: true };
  }

  return { kind: 'miss' };
}
