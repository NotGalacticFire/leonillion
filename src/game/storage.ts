import type { IncomingChallenge, Prefs, RunState } from '../types.ts';

const RUN_PREFIX = 'gta6llion:v1:run:';
const CHALLENGES_KEY = 'gta6llion:v1:challenges';
const PREFS_KEY = 'gta6llion:v1:prefs';
const MAX_CHALLENGES = 20;

const memoryStore = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) return stored;
    }
  } catch {
    // Fall back to in-memory storage when localStorage is unavailable or blocked.
  }
  return memoryStore.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Keep the in-memory copy when localStorage throws (e.g. quota or private mode).
  }
}

export function loadRun(editionId: string): RunState | null {
  const raw = readRaw(`${RUN_PREFIX}${editionId}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (
      parsed &&
      parsed.v === 1 &&
      parsed.editionId === editionId &&
      typeof parsed.phase === 'string' &&
      typeof parsed.roundIndex === 'number' &&
      Array.isArray(parsed.rounds)
    ) {
      return {
        v: 1,
        editionId,
        phase: parsed.phase as RunState['phase'],
        roundIndex: parsed.roundIndex,
        deadline: typeof parsed.deadline === 'number' ? parsed.deadline : null,
        frozenRemainingMs: typeof parsed.frozenRemainingMs === 'number' ? parsed.frozenRemainingMs : 0,
        lastGuess: typeof parsed.lastGuess === 'string' ? parsed.lastGuess : '',
        rounds: parsed.rounds,
      };
    }
  } catch {
    // Corrupt state; ignore and start fresh.
  }
  return null;
}

export function saveRun(state: RunState): void {
  writeRaw(`${RUN_PREFIX}${state.editionId}`, JSON.stringify(state));
}

export function loadChallenges(): IncomingChallenge[] {
  const raw = readRaw(CHALLENGES_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is IncomingChallenge =>
          item &&
          typeof item.code === 'string' &&
          typeof item.editionId === 'string' &&
          Array.isArray(item.answers) &&
          typeof item.openedAt === 'number'
      );
    }
  } catch {
    // Ignore corrupt challenges list.
  }
  return [];
}

/**
 * Store an incoming challenge without ever touching the personal run key.
 */
export function recordChallenge(challenge: IncomingChallenge): void {
  const list = loadChallenges().filter((c) => c.code !== challenge.code);
  list.unshift(challenge);
  if (list.length > MAX_CHALLENGES) {
    list.length = MAX_CHALLENGES;
  }
  writeRaw(CHALLENGES_KEY, JSON.stringify(list));
}

export function loadPrefs(): Prefs {
  const raw = readRaw(PREFS_KEY);
  if (!raw) return { muted: false };
  try {
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return { muted: Boolean(parsed?.muted) };
  } catch {
    return { muted: false };
  }
}

export function savePrefs(prefs: Prefs): void {
  writeRaw(PREFS_KEY, JSON.stringify({ muted: Boolean(prefs.muted) }));
}
