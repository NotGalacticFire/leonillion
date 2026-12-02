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

export type InfinitePhase = 'ready' | 'answering' | 'reveal' | 'over';

export interface InfiniteRunState {
  v: 1;
  filter: InfiniteFilter;
  phase: InfinitePhase;
  roundNumber: number;
  categoryId: string;
  deckQueue: string[];
  usedAnswerIds: Record<string, string[]>;
  deadline: number | null;
  frozenRemainingMs: number;
  lastGuess: string;
  totalPoints: number;
  totalStars: number;
  currentStreak: number;
  peakStreak: number;
  roundsCleared: number;
  lastRound: {
    outcome: RoundOutcome;
    answerId: string | null;
    points: number;
    star: 0 | 1;
  } | null;
  endReason: 'miss' | 'cashout' | null;
}

export interface InfiniteBestStats {
  bestPoints: number;
  bestStreak: number;
  bestStars: number;
  runsPlayed: number;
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
