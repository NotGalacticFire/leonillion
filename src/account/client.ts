/**
 * Browser side of Leonillion accounts: who is signed in, whether they own
 * Infinite Mode, and keeping their stats synced with the server.
 *
 * The server is the only source of truth for purchases. Nothing in local
 * storage can unlock Infinite Mode.
 */
import type { SyncedStats } from '../game/statsMerge.ts';
import type { Answer, InfiniteFilter, InfiniteSet } from '../types.ts';

export type AccountStatus = 'loading' | 'ready' | 'offline';

export interface AccountState {
  status: AccountStatus;
  user: { email: string; name: string | null } | null;
  infiniteUnlocked: boolean;
  providers: { google: boolean; email: boolean };
  /** Whether the AI referee is switched on server-side. */
  referee: boolean;
  dev: boolean;
}

export interface StatsBridge {
  read(): SyncedStats;
  write(stats: SyncedStats): void;
}

let state: AccountState = {
  status: 'loading',
  user: null,
  infiniteUnlocked: false,
  providers: { google: false, email: false },
  referee: false,
  dev: false,
};
const listeners = new Set<(s: AccountState) => void>();
let statsBridge: StatsBridge | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

export function getAccount(): AccountState {
  return state;
}

export function onAccountChange(cb: (s: AccountState) => void): void {
  listeners.add(cb);
}

function setState(patch: Partial<AccountState>): void {
  state = { ...state, ...patch };
  for (const cb of listeners) cb(state);
}

export function setStatsBridge(bridge: StatsBridge): void {
  statsBridge = bridge;
}

async function api<T>(
  path: string,
  init: RequestInit & { jsonBody?: unknown } = {}
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const { jsonBody, ...rest } = init;
  try {
    const res = await fetch(path, {
      credentials: 'same-origin',
      ...rest,
      headers: {
        ...(jsonBody !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(rest.headers ?? {}),
      },
      body: jsonBody !== undefined ? JSON.stringify(jsonBody) : rest.body,
    });
    const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
    const body = isJson ? ((await res.json()) as T & { error?: string }) : null;
    if (!res.ok || !body) {
      return {
        ok: false,
        status: res.status,
        error: body?.error ?? 'Could not reach the Leonillion server.',
      };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, status: 0, error: 'You appear to be offline.' };
  }
}

interface MeResponse {
  user: AccountState['user'];
  infiniteUnlocked: boolean;
  stats: SyncedStats | null;
  providers: AccountState['providers'];
  referee?: boolean;
  dev: boolean;
}

/** Fetch the session from the server, then merge this device's stats with the account's. */
export async function refreshAccount(): Promise<void> {
  const res = await api<MeResponse>('/api/me');
  if (!res.ok) {
    setState({ status: 'offline', user: null, infiniteUnlocked: false });
    return;
  }
  const { user, infiniteUnlocked, providers, dev } = res.data;
  setState({ status: 'ready', user, infiniteUnlocked, providers, referee: Boolean(res.data.referee), dev });
  if (user) await syncStatsNow();
}

export async function syncStatsNow(): Promise<void> {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (!state.user || !statsBridge) return;
  const res = await api<{ stats: SyncedStats }>('/api/stats', {
    method: 'POST',
    jsonBody: statsBridge.read(),
  });
  if (res.ok) {
    statsBridge.write(res.data.stats);
    setState({});
  }
}

/** Debounced sync, called whenever local stats change. No-op when signed out. */
export function scheduleStatsSync(): void {
  if (!state.user) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => void syncStatsNow(), 600);
}

export function googleSignInUrl(next: string): string {
  return `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}`;
}

export async function requestEmailLink(
  email: string,
  next: string
): Promise<{ ok: true; devLink?: string } | { ok: false; error: string }> {
  const res = await api<{ ok: true; devLink?: string }>('/api/auth/email', {
    method: 'POST',
    jsonBody: { email, next },
  });
  return res.ok ? { ok: true, devLink: res.data.devLink } : { ok: false, error: res.error };
}

export async function redeemLoginToken(token: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await api<{ ok: true }>('/api/auth/email/redeem', {
    method: 'POST',
    jsonBody: { token },
  });
  if (!res.ok) return { ok: false, error: res.error };
  await refreshAccount();
  return { ok: true };
}

export async function signOut(): Promise<void> {
  await syncStatsNow();
  await api('/api/auth/logout', { method: 'POST', jsonBody: {} });
  setState({ user: null, infiniteUnlocked: false });
}

export async function startCheckout(): Promise<{ ok: true; url?: string; alreadyOwned?: boolean } | { ok: false; error: string }> {
  const res = await api<{ url?: string; alreadyOwned?: boolean }>('/api/checkout', {
    method: 'POST',
    jsonBody: {},
  });
  if (!res.ok) return { ok: false, error: res.error };
  if (res.data.alreadyOwned) await refreshAccount();
  return { ok: true, ...res.data };
}

export async function confirmCheckout(sessionId: string): Promise<void> {
  const res = await api<{ infiniteUnlocked: boolean }>('/api/checkout/confirm', {
    method: 'POST',
    jsonBody: { sessionId },
  });
  if (res.ok) setState({ infiniteUnlocked: res.data.infiniteUnlocked });
}

export async function dealInfiniteSet(
  filter: InfiniteFilter
): Promise<{ ok: true; set: InfiniteSet } | { ok: false; error: string; status: number }> {
  const res = await api<{ set: InfiniteSet }>('/api/infinite/set', { method: 'POST', jsonBody: { filter } });
  if (!res.ok) return { ok: false, error: res.error, status: res.status };
  return { ok: true, set: res.data.set };
}

export type RefereeVerdict =
  | { verdict: 'existing'; answerId: string }
  | { verdict: 'new'; answer: Answer }
  | { verdict: 'wrong'; message?: string }
  | { verdict: 'unavailable' };

/** Ask the AI referee about a guess that wasn't in the answer list. Never throws. */
export async function askReferee(
  categoryId: string,
  guess: string,
  mode: 'daily' | 'infinite'
): Promise<RefereeVerdict> {
  if (!state.referee) return { verdict: 'unavailable' };
  const res = await api<RefereeVerdict>('/api/judge', { method: 'POST', jsonBody: { categoryId, guess, mode } });
  return res.ok ? res.data : { verdict: 'unavailable' };
}

export type PlayEvent =
  | 'daily-start'
  | 'daily-finish'
  | 'vi-start'
  | 'vi-finish'
  | 'infinite-start'
  | 'infinite-set'
  | 'share'
  | 'challenge-open';

/** Anonymous play counter for the admin stats page. Fire-and-forget; never throws. */
export function trackEvent(kind: PlayEvent): void {
  try {
    void fetch('/api/event', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind }),
    }).catch(() => undefined);
  } catch {
    // ignore
  }
}

/** Count a finished round (anonymous) and get its rarity numbers back. Never throws. */
export async function reportRound(
  categoryId: string,
  answerId: string | null
): Promise<import('../game/rarity.ts').RoundRarity | null> {
  const res = await api<import('../game/rarity.ts').RoundRarity>('/api/round', {
    method: 'POST',
    jsonBody: { categoryId, answerId },
  });
  return res.ok ? res.data : null;
}
