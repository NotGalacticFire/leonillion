import type { Edition, RoundOutcome, RoundResult, RunState } from '../types.ts';
import { matchGuess } from './match.ts';
import { scoreAnswer } from './scoring.ts';

export const ROUND_MS = 20_000;

export function createInitialRun(editionId: string): RunState {
  return {
    v: 1,
    editionId,
    phase: 'intro',
    roundIndex: 0,
    deadline: null,
    frozenRemainingMs: ROUND_MS,
    lastGuess: '',
    rounds: [],
  };
}

export function startRoundState(state: RunState, now = Date.now()): RunState {
  return {
    ...state,
    phase: 'answering',
    deadline: now + ROUND_MS,
    frozenRemainingMs: ROUND_MS,
    lastGuess: '',
  };
}

export function getRemainingMs(state: RunState, now = Date.now()): number {
  if (state.phase !== 'answering' || state.deadline === null) {
    return Math.max(0, state.frozenRemainingMs);
  }
  return Math.max(0, state.deadline - now);
}

/**
 * Lock the active round exactly once.
 * Returns { state, locked: false } if not in 'answering' or roundIndex already locked.
 */
export function lockRoundState(
  edition: Edition,
  state: RunState,
  outcome: RoundOutcome,
  answerId: string | null = null,
  now = Date.now(),
  expectedRoundIndex?: number
): { state: RunState; locked: boolean } {
  if (state.phase !== 'answering') {
    return { state, locked: false };
  }
  if (expectedRoundIndex !== undefined && state.roundIndex !== expectedRoundIndex) {
    return { state, locked: false };
  }
  if (state.rounds.length > state.roundIndex) {
    return { state, locked: false };
  }

  const category = edition.categories[state.roundIndex];
  if (!category) {
    return { state, locked: false };
  }

  const remainingMs =
    outcome === 'timeout' ? 0 : Math.max(0, (state.deadline ?? now) - now);

  let resolvedAnswerId: string | null = null;
  let points = 0;
  let star: 0 | 1 = 0;

  if (outcome === 'correct' && answerId) {
    const answer = category.answers.find((a) => a.id === answerId) ?? null;
    if (answer) {
      resolvedAnswerId = answer.id;
      const scored = scoreAnswer(answer);
      points = scored.points;
      star = scored.star;
    }
  }

  const result: RoundResult = {
    outcome,
    answerId: resolvedAnswerId,
    points,
    star,
    remainingMs,
  };

  const nextState: RunState = {
    ...state,
    phase: 'reveal',
    deadline: null,
    frozenRemainingMs: remainingMs,
    rounds: [...state.rounds, result],
  };

  return { state: nextState, locked: true };
}

export type SubmitOutcome =
  | { kind: 'locked'; state: RunState; outcome: 'correct' | 'timeout' }
  /** `miss` is true when the guess simply wasn't on the list (the AI referee may still accept it). */
  | { kind: 'retry'; state: RunState; feedback: string; miss?: boolean }
  | { kind: 'ignored'; state: RunState };

export function submitGuessState(
  edition: Edition,
  state: RunState,
  rawGuess: string,
  now = Date.now()
): SubmitOutcome {
  if (state.phase !== 'answering') {
    return { kind: 'ignored', state };
  }

  if (state.deadline !== null && now >= state.deadline) {
    const { state: timedOut, locked } = lockRoundState(
      edition,
      state,
      'timeout',
      null,
      now,
      state.roundIndex
    );
    return locked
      ? { kind: 'locked', state: timedOut, outcome: 'timeout' }
      : { kind: 'ignored', state };
  }

  const trimmed = rawGuess.trim();
  if (!trimmed) {
    return {
      kind: 'retry',
      state: { ...state, lastGuess: '' },
      feedback: '✕ Type an answer or tap Skip.',
    };
  }

  const category = edition.categories[state.roundIndex];
  const match = matchGuess(category, trimmed);

  if (match.kind === 'match') {
    const { state: next, locked } = lockRoundState(
      edition,
      { ...state, lastGuess: trimmed },
      'correct',
      match.answer.id,
      now,
      state.roundIndex
    );
    return locked
      ? { kind: 'locked', state: next, outcome: 'correct' }
      : { kind: 'ignored', state };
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
    feedback: missFeedback(trimmed),
    miss: true,
  };
}

export function missFeedback(guess: string): string {
  return `✕ "${guess}" isn't on this sheet. Try another.`;
}

export function skipRoundState(
  edition: Edition,
  state: RunState,
  now = Date.now()
): { state: RunState; locked: boolean } {
  if (state.phase === 'answering' && state.deadline !== null && now >= state.deadline) {
    return lockRoundState(edition, state, 'timeout', null, now, state.roundIndex);
  }
  return lockRoundState(edition, state, 'skip', null, now, state.roundIndex);
}

export function advanceAfterReveal(
  edition: Edition,
  state: RunState,
  now = Date.now()
): RunState {
  if (state.phase !== 'reveal') return state;
  const nextIndex = state.roundIndex + 1;
  if (nextIndex >= edition.categories.length) {
    return {
      ...state,
      phase: 'done',
      deadline: null,
      frozenRemainingMs: 0,
      lastGuess: '',
    };
  }
  return startRoundState(
    {
      ...state,
      roundIndex: nextIndex,
    },
    now
  );
}

/**
 * Reconcile a persisted run on page load: if answering and deadline passed, lock timeout.
 */
export function reconcileRunOnLoad(
  edition: Edition,
  state: RunState,
  now = Date.now()
): { state: RunState; timedOutOnLoad: boolean } {
  if (state.phase === 'answering') {
    if (state.rounds.length > state.roundIndex) {
      return {
        state: { ...state, phase: 'reveal', deadline: null },
        timedOutOnLoad: false,
      };
    }
    if (state.deadline === null || now >= state.deadline) {
      const { state: lockedState, locked } = lockRoundState(
        edition,
        state,
        'timeout',
        null,
        now,
        state.roundIndex
      );
      return { state: lockedState, timedOutOnLoad: locked };
    }
  }
  return { state, timedOutOnLoad: false };
}
