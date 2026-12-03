/** Answer rarity ("Found by 3% of players") shown on reveals and in share text. */

export interface RoundRarity {
  /** Rounds of this category played by anyone (any outcome). */
  plays: number;
  /** Rounds of this category answered correctly. */
  correct: number;
  /** How many times this player's answer was given (null for a miss). */
  answerCount: number | null;
}

/** Below this many plays the percentages are too noisy to show. */
export const MIN_PLAYS_FOR_PERCENT = 5;

export function formatPercent(n: number, d: number): string {
  if (d <= 0) return '0%';
  const p = (n / d) * 100;
  if (p > 0 && p < 1) return 'less than 1%';
  return `${Math.round(p)}%`;
}

/** The line under a reveal, or null when there's nothing meaningful to say yet. */
export function rarityLine(r: RoundRarity | undefined): string | null {
  if (!r) return null;
  const answered = r.answerCount !== null;
  if (r.plays < MIN_PLAYS_FOR_PERCENT) {
    return answered ? "You're one of the first players to find this one." : null;
  }
  if (answered) return `Found by ${formatPercent(r.answerCount ?? 0, r.plays)} of players`;
  return `${formatPercent(r.correct, r.plays)} of players got this one`;
}

/** Spoiler-free brag line for share text: the player's rarest answer, if it's notably rare. */
export function rarestShareLine(rounds: (RoundRarity | undefined)[]): string | null {
  let best: number | null = null;
  for (const r of rounds) {
    if (!r || r.answerCount === null || r.plays < MIN_PLAYS_FOR_PERCENT) continue;
    const share = r.answerCount / r.plays;
    if (best === null || share < best) best = share;
  }
  if (best === null || best > 0.5) return null;
  return `Rarest find: only ${formatPercent(best * 100, 100)} of players got it`;
}

const STORE_KEY = 'leonillion:v3:rarity';
const MAX_EDITIONS = 30;

/** Rarity results this device has seen, by edition id then round index. */
export function loadRarityStore(): Map<string, (RoundRarity | undefined)[]> {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const obj = raw ? (JSON.parse(raw) as Record<string, (RoundRarity | null)[]>) : {};
    return new Map(Object.entries(obj).map(([k, v]) => [k, v.map((x) => x ?? undefined)]));
  } catch {
    return new Map();
  }
}

export function saveRarityStore(store: Map<string, (RoundRarity | undefined)[]>): void {
  try {
    const entries = [...store.entries()].slice(-MAX_EDITIONS);
    window.localStorage.setItem(
      STORE_KEY,
      JSON.stringify(Object.fromEntries(entries.map(([k, v]) => [k, v.map((x) => x ?? null)])))
    );
  } catch {
    // storage unavailable: rarity still shows for this session
  }
}
