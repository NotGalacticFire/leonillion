import type { Answer, Edition, Tier } from '../types.ts';

export const TIER_POINTS: Record<Tier, number> = {
  familiar: 25,
  'fan-pick': 50,
  'deep-cut': 75,
  legendary: 100,
};

export const TIER_LABEL: Record<Tier, string> = {
  familiar: 'Familiar',
  'fan-pick': 'Fan Pick',
  'deep-cut': 'Deep Cut',
  legendary: 'Legendary',
};

export const VALID_TIERS: readonly Tier[] = [
  'familiar',
  'fan-pick',
  'deep-cut',
  'legendary',
] as const;

export const MAX_POINTS = 500;
export const MAX_STARS = 5;

export function starsFor(tier: Tier): 0 | 1 {
  return tier === 'deep-cut' || tier === 'legendary' ? 1 : 0;
}

export function scoreAnswer(answer: Answer | null): { points: number; star: 0 | 1 } {
  if (!answer) return { points: 0, star: 0 };
  return {
    points: TIER_POINTS[answer.tier],
    star: starsFor(answer.tier),
  };
}

export interface SheetRow {
  categoryId: string;
  categoryLabel: string;
  answer: Answer | null;
  tier: Tier | null;
  points: number;
  star: 0 | 1;
}

export interface ScoredSheet {
  rows: SheetRow[];
  total: number;
  stars: number;
}

/**
 * Compute scores purely from local puzzle data and canonical answer IDs.
 * Never trusts scores supplied externally (e.g. in a URL).
 */
export function scoreSheet(edition: Edition, answerIds: (string | null)[]): ScoredSheet {
  const rows: SheetRow[] = edition.categories.map((cat, idx) => {
    const rawId = answerIds[idx] ?? null;
    const answer = rawId ? (cat.answers.find((a) => a.id === rawId) ?? null) : null;
    const { points, star } = scoreAnswer(answer);
    return {
      categoryId: cat.id,
      categoryLabel: cat.label,
      answer,
      tier: answer ? answer.tier : null,
      points,
      star,
    };
  });

  const total = rows.reduce((sum, r) => sum + r.points, 0);
  const stars = rows.reduce((sum, r) => sum + r.star, 0);
  return { rows, total, stars };
}

export function starGlyphs(stars: number): string {
  const clamped = Math.max(0, Math.min(MAX_STARS, Math.floor(stars)));
  return '★'.repeat(clamped) + '☆'.repeat(MAX_STARS - clamped);
}

const TIER_SQUARE: Record<Tier, string> = {
  familiar: '🟨',
  'fan-pick': '🟧',
  'deep-cut': '🟥',
  legendary: '🟪',
};

/** One square per round by rarity (⬛ = no answer), Wordle-style and spoiler-free. */
export function shareRow(tiers: (Tier | null)[]): string {
  return tiers.map((t) => (t ? TIER_SQUARE[t] : '⬛')).join('');
}

export function formatShareText(
  editionTitle: string,
  total: number,
  stars: number,
  tiers?: (Tier | null)[]
): string {
  const head = `Leonillion · ${editionTitle} · ${starGlyphs(stars)} · ${total}/${MAX_POINTS}. Beat my sheet.`;
  return tiers && tiers.length ? `${head}\n${shareRow(tiers)}` : head;
}

export interface ComparisonSummary {
  theirs: ScoredSheet;
  yours: ScoredSheet;
  exactMatches: boolean[];
  biggestSwingIndex: number; // -1 if all diffs are 0
  biggestSwingAmount: number;
}

export function compareSheets(
  edition: Edition,
  theirAnswerIds: (string | null)[],
  yourAnswerIds: (string | null)[]
): ComparisonSummary {
  const theirs = scoreSheet(edition, theirAnswerIds);
  const yours = scoreSheet(edition, yourAnswerIds);

  const exactMatches = edition.categories.map((_, i) => {
    const a = theirs.rows[i]?.answer?.id ?? null;
    const b = yours.rows[i]?.answer?.id ?? null;
    return a !== null && a === b;
  });

  let biggestSwingIndex = -1;
  let biggestSwingAmount = 0;

  for (let i = 0; i < edition.categories.length; i++) {
    const diff = Math.abs(theirs.rows[i].points - yours.rows[i].points);
    if (diff > biggestSwingAmount) {
      biggestSwingAmount = diff;
      biggestSwingIndex = i;
    }
  }

  return {
    theirs,
    yours,
    exactMatches,
    biggestSwingIndex,
    biggestSwingAmount,
  };
}
