import type { Category, InfiniteFilter, InfiniteRunState } from '../types.ts';
import { VI_CATEGORIES } from '../data/categories/gta6.ts';
import { ALL_CATEGORIES } from '../data/editions/index.ts';
import { matchGuess } from './match.ts';
import { ROUND_MS } from './run.ts';
import { scoreAnswer } from './scoring.ts';

const categoryById = new Map<string, Category>(ALL_CATEGORIES.map((c) => [c.id, c]));

export function getPoolForFilter(filter: InfiniteFilter): Category[] {
  return filter === 'gta6' ? VI_CATEGORIES : ALL_CATEGORIES;
}

export function getCategoryById(id: string): Category {
  return categoryById.get(id) ?? VI_CATEGORIES[0];
}

function shuffleIds(ids: string[], avoidFirstId?: string): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirstId && arr.length > 1 && arr[0] === avoidFirstId) {
    const first = arr.shift()!;
    arr.push(first);
  }
  return arr;
}

function drawFromDeck(
  filter: InfiniteFilter,
  currentQueue: string[],
  avoidCategoryId?: string
): { categoryId: string; deckQueue: string[] } {
  const poolIds = getPoolForFilter(filter).map((c) => c.id);
  const validQueue = currentQueue.filter((id) => poolIds.includes(id));
  const queue = validQueue.length > 0 ? [...validQueue] : shuffleIds(poolIds, avoidCategoryId);
  const categoryId = queue.shift() ?? poolIds[0];
  return { categoryId, deckQueue: queue };
}

export function createInfiniteRun(filter: InfiniteFilter = 'gta6'): InfiniteRunState {
  const { categoryId, deckQueue } = drawFromDeck(filter, []);
  return {
    v: 1,
    filter,
    phase: 'ready',
    roundNumber: 1,
    categoryId,
    deckQueue,
    usedAnswerIds: {},
    deadline: null,
    frozenRemainingMs: ROUND_MS,
    lastGuess: '',
    totalPoints: 0,
    totalStars: 0,
    currentStreak: 0,
    peakStreak: 0,
    roundsCleared: 0,
    lastRound: null,
    endReason: null,
  };
}

export function startInfiniteRound(state: InfiniteRunState, now = Date.now()): InfiniteRunState {
  return {
    ...state,
    phase: 'answering',
    deadline: now + ROUND_MS,
    frozenRemainingMs: ROUND_MS,
    lastGuess: '',
  };
}

export function getInfiniteRemainingMs(state: InfiniteRunState, now = Date.now()): number {
  if (state.phase !== 'answering' || state.deadline === null) {
    return Math.max(0, state.frozenRemainingMs);
  }
  return Math.max(0, state.deadline - now);
}

export type InfiniteSubmitOutcome =
  | { kind: 'correct'; state: InfiniteRunState }
  | { kind: 'ended'; state: InfiniteRunState }
  | { kind: 'retry'; state: InfiniteRunState; feedback: string }
  | { kind: 'ignored'; state: InfiniteRunState };

export function submitInfiniteGuess(
  state: InfiniteRunState,
  rawGuess: string,
  now = Date.now()
): InfiniteSubmitOutcome {
  if (state.phase !== 'answering') {
    return { kind: 'ignored', state };
  }

  if (state.deadline !== null && now >= state.deadline) {
    return {
      kind: 'ended',
      state: endInfiniteRun(state, 'miss', 'timeout'),
    };
  }

  const trimmed = rawGuess.trim();
  if (!trimmed) {
    return {
      kind: 'retry',
      state: { ...state, lastGuess: '' },
      feedback: '✕ Type an answer or tap End run.',
    };
  }

  const category = getCategoryById(state.categoryId);
  const match = matchGuess(category, trimmed);

  if (match.kind === 'match') {
    const usedInCat = state.usedAnswerIds[category.id] ?? [];
    if (usedInCat.includes(match.answer.id)) {
      return {
        kind: 'retry',
        state: { ...state, lastGuess: trimmed },
        feedback: `✕ Already played "${match.answer.name}" in this run — pull a deeper cut!`,
      };
    }

    const { points, star } = scoreAnswer(match.answer);
    const remainingMs = Math.max(0, (state.deadline ?? now) - now);
    const nextStreak = state.currentStreak + 1;

    const nextState: InfiniteRunState = {
      ...state,
      phase: 'reveal',
      deadline: null,
      frozenRemainingMs: remainingMs,
      lastGuess: trimmed,
      totalPoints: state.totalPoints + points,
      totalStars: state.totalStars + star,
      currentStreak: nextStreak,
      peakStreak: Math.max(state.peakStreak, nextStreak),
      roundsCleared: state.roundsCleared + 1,
      usedAnswerIds: {
        ...state.usedAnswerIds,
        [category.id]: [...usedInCat, match.answer.id],
      },
      lastRound: {
        outcome: 'correct',
        answerId: match.answer.id,
        points,
        star,
      },
    };

    return { kind: 'correct', state: nextState };
  }

  if (match.kind === 'out-of-scope') {
    return {
      kind: 'retry',
      state: { ...state, lastGuess: trimmed },
      feedback: `✕ ${match.message}`,
    };
  }

  return {
    kind: 'retry',
    state: { ...state, lastGuess: trimmed },
    feedback: `✕ "${trimmed}" isn't on this sheet. Try another.`,
  };
}

export function endInfiniteRun(
  state: InfiniteRunState,
  reason: 'miss' | 'cashout',
  missOutcome: 'skip' | 'timeout' = 'skip'
): InfiniteRunState {
  if (state.phase === 'over') return state;
  return {
    ...state,
    phase: 'over',
    deadline: null,
    frozenRemainingMs: 0,
    currentStreak: reason === 'miss' ? 0 : state.currentStreak,
    lastRound:
      reason === 'miss'
        ? {
            outcome: missOutcome,
            answerId: null,
            points: 0,
            star: 0,
          }
        : state.lastRound,
    endReason: reason,
  };
}

export function advanceInfiniteRound(
  state: InfiniteRunState,
  now = Date.now()
): InfiniteRunState {
  if (state.phase !== 'reveal') return state;
  const { categoryId, deckQueue } = drawFromDeck(state.filter, state.deckQueue, state.categoryId);
  return {
    ...state,
    phase: 'answering',
    roundNumber: state.roundNumber + 1,
    categoryId,
    deckQueue,
    deadline: now + ROUND_MS,
    frozenRemainingMs: ROUND_MS,
    lastGuess: '',
  };
}

export function reconcileInfiniteRunOnLoad(
  state: InfiniteRunState,
  now = Date.now()
): { state: InfiniteRunState; endedOnLoad: boolean } {
  if (state.phase === 'answering' && (state.deadline === null || now >= state.deadline)) {
    return {
      state: endInfiniteRun(state, 'miss', 'timeout'),
      endedOnLoad: true,
    };
  }
  return { state, endedOnLoad: false };
}
