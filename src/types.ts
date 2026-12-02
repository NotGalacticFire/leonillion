export type Tier = 'familiar' | 'fan-pick' | 'deep-cut' | 'legendary';

export type CategoryEra = 'gta6' | 'series';

export type AppMode = 'all' | 'gta6' | 'infinite';

export type InfiniteFilter = 'gta6' | 'all';

export interface Answer {
  id: string;
  name: string;
  aliases: string[];
  tier: Tier;
  reveal: string;
}

export interface OutOfScopeRule {
  match: string[];
  message: string;
}

export interface Category {
  id: string;
  era: CategoryEra;
  label: string;
  prompt: string;
  scope: string;
  sources: string[];
  missRevealId: string;
  answers: Answer[];
  outOfScope?: OutOfScopeRule[];
  /**
   * First local date (YYYY-MM-DD) this category may appear in daily dispatches.
   * Required for every category added after launch, and must be a FUTURE date when
   * you add it, so already-published days (and share links / synced stats for them)
   * never change. Infinite Mode can use it immediately.
   */
  addedOn?: string;
}

export interface Edition {
  id: string;
  title: string;
  number: number;
  /** Local YYYY-MM-DD activation date, or null for evergreen legacy edition. */
  activeFrom: string | null;
  frozenAt: string;
  categories: Category[];
}

export type RoundOutcome = 'correct' | 'skip' | 'timeout';

export interface RoundResult {
  outcome: RoundOutcome;
  answerId: string | null;
  points: number;
  star: 0 | 1;
  remainingMs: number;
}

export type RunPhase = 'intro' | 'answering' | 'reveal' | 'done';

export interface RunState {
  v: 1;
  editionId: string;
  phase: RunPhase;
  roundIndex: number;
  deadline: number | null;
  frozenRemainingMs: number;
  lastGuess: string;
  rounds: RoundResult[];
}

export interface PlayerStats {
  played: number;
  streak: number;
  maxStreak: number;
  bestScore: number;
  totalStars: number;
  lastCompletedDate: string | null;
  completed: Record<string, (string | null)[]>;
}

export interface InfiniteBestStats {
  /** Highest score in a single 5-prompt set (max 500). */
  bestSetScore: number;
  /** Most wanted stars earned in a single set (max 5). */
  bestSetStars: number;
  setsPlayed: number;
  totalPoints: number;
  totalStars: number;
}

/** One dealt Infinite set: five categories played like a daily dispatch. */
export interface InfiniteSet {
  id: string;
  filter: InfiniteFilter;
  /** 1-based count of sets this player has been dealt. */
  number: number;
  categories: Category[];
  /** True when the player has seen every category in this pool and it reshuffled. */
  reshuffled: boolean;
}

export interface IncomingChallenge {
  code: string;
  editionId: string;
  answers: (string | null)[];
  openedAt: number;
}

export interface Prefs {
  muted: boolean;
}
