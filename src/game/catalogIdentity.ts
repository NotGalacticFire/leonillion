/**
 * Shared canonical category identity, used by the daily schedule, the Infinite dealer and
 * the catalog audit. Two catalog rows are the SAME category for repeat purposes when:
 *
 *  - an owner listed them in KNOWN_EQUIVALENTS, or
 *  - their prompts normalize to the same key, or
 *  - at least half of the smaller answer set is shared, where an answer matches when ANY of its
 *    forms (name or alias) matches any form of the other answer. Renaming the canonical name but
 *    keeping the old one as an alias therefore cannot hide a duplicate. This is the same 50% rule
 *    the generator and importer use to reject new duplicates (worker/categoryPolicy.ts).
 *
 * Equivalence is transitive (union-find), so a chain of overlapping rows is one category. Rows are
 * never deleted or renamed: the canonical key is just the earliest member in catalog order
 * (bundled launch order first, then later additions), so existing IDs, tiers, editions and share
 * links are untouched. History keeps raw served IDs; callers map them through `canonical()` at
 * read time, so a later bridging row can merge classes without migrating stored history.
 */
import { normalizeKey } from './normalize.ts';

/** Matches MAX_OVERLAP in worker/categoryPolicy.ts (kept here so the browser bundle needn't import the Worker). */
export const SAME_CATEGORY_OVERLAP = 0.5;

/**
 * Owner-confirmed equivalences that content checks cannot see (e.g. a reworded prompt whose answer
 * list was rewritten entirely). Map a category id to the id it duplicates. Empty until confirmed.
 */
export const KNOWN_EQUIVALENTS: Readonly<Record<string, string>> = {};

export interface IdentityAnswer {
  name: string;
  aliases?: readonly string[] | null;
}

export interface IdentitySource {
  id: string;
  prompt?: string | null;
  answers?: readonly IdentityAnswer[] | null;
}

export interface CatalogIdentity {
  /** Canonical key for a catalog id (the id itself when unknown to the index). */
  canonical(id: string): string;
  /** Every catalog id sharing `id`'s canonical key (including `id`). */
  members(id: string): string[];
  /** Equivalence classes with more than one member: the duplicates found. */
  duplicateGroups(): { canonical: string; ids: string[]; reasons: string[] }[];
  readonly size: number;
}

function answerForms(a: IdentityAnswer): string[] {
  return [a.name, ...(a.aliases ?? [])].map((s) => normalizeKey(String(s ?? ''))).filter(Boolean);
}

/** Build the identity index. `catalog` order decides canonical keys: put older rows first. */
export function buildCatalogIdentity(
  catalog: readonly IdentitySource[],
  known: Readonly<Record<string, string>> = KNOWN_EQUIVALENTS
): CatalogIdentity {
  // Collapse repeated ids (the same row listed twice) to their first position.
  const index = new Map<string, number>();
  const rows: IdentitySource[] = [];
  for (const row of catalog) {
    if (!row || typeof row.id !== 'string' || index.has(row.id)) continue;
    index.set(row.id, rows.length);
    rows.push(row);
  }

  const parent = rows.map((_, i) => i);
  const reasons = new Map<number, Set<string>>();
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a: number, b: number, why: string) => {
    const ra = find(a);
    const rb = find(b);
    const root = Math.min(ra, rb);
    const other = Math.max(ra, rb);
    if (ra !== rb) parent[other] = root;
    const set = reasons.get(root) ?? new Set<string>();
    for (const r of [...(reasons.get(other) ?? []), why]) set.add(r);
    reasons.set(root, set);
  };

  // 1. Owner-confirmed equivalences.
  for (const [a, b] of Object.entries(known)) {
    const ia = index.get(a);
    const ib = index.get(b);
    if (ia !== undefined && ib !== undefined) union(ia, ib, `known: ${a} = ${b}`);
  }

  // 2. Same normalized prompt.
  const byPrompt = new Map<string, number>();
  rows.forEach((row, i) => {
    const key = normalizeKey(String(row.prompt ?? ''));
    if (!key) return;
    const first = byPrompt.get(key);
    if (first === undefined) byPrompt.set(key, i);
    else union(first, i, `same prompt: ${rows[first].id} / ${row.id}`);
  });

  // 3. Answer-set overlap via an inverted index (form -> rows), so cost grows with answers, not rows².
  const formsPerAnswer = rows.map((row) => (row.answers ?? []).map(answerForms).filter((f) => f.length));
  const postings = new Map<string, Set<number>>();
  formsPerAnswer.forEach((answers, i) => {
    for (const forms of answers) {
      for (const f of forms) {
        const set = postings.get(f) ?? new Set<number>();
        set.add(i);
        postings.set(f, set);
      }
    }
  });
  formsPerAnswer.forEach((answers, i) => {
    if (!answers.length) return;
    const shared = new Map<number, number>();
    for (const forms of answers) {
      const hit = new Set<number>();
      for (const f of forms) for (const j of postings.get(f) ?? []) if (j !== i) hit.add(j);
      for (const j of hit) shared.set(j, (shared.get(j) ?? 0) + 1);
    }
    // `count` = how many of i's answers appear in j. Both directions are visited (as i and as j),
    // because alias-heavy rows can match asymmetrically.
    for (const [j, count] of shared) {
      const smaller = Math.min(answers.length, formsPerAnswer[j].length);
      if (smaller > 0 && count / smaller >= SAME_CATEGORY_OVERLAP) {
        const [a, b] = i < j ? [i, j] : [j, i];
        union(a, b, `${Math.round((count / smaller) * 100)}% shared answers: ${rows[a].id} / ${rows[b].id}`);
      }
    }
  });

  const canonicalIdx = rows.map((_, i) => find(i));
  const classes = new Map<number, string[]>();
  canonicalIdx.forEach((root, i) => {
    const list = classes.get(root) ?? [];
    list.push(rows[i].id);
    classes.set(root, list);
  });

  return {
    size: rows.length,
    canonical(id: string): string {
      const i = index.get(id);
      return i === undefined ? id : rows[canonicalIdx[i]].id;
    },
    members(id: string): string[] {
      const i = index.get(id);
      return i === undefined ? [id] : [...(classes.get(canonicalIdx[i]) ?? [id])];
    },
    duplicateGroups() {
      return [...classes.entries()]
        .filter(([, ids]) => ids.length > 1)
        .map(([root, ids]) => ({ canonical: rows[root].id, ids, reasons: [...(reasons.get(root) ?? [])] }));
    },
  };
}
