export type Tier = 'familiar' | 'fan-pick' | 'deep-cut' | 'legendary';

export type CategoryEra = 'gta6' | 'series';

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

export interface IncomingChallenge {
  code: string;
  editionId: string;
  answers: (string | null)[];
  openedAt: number;
}

export interface Prefs {
  muted: boolean;
}
