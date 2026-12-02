/// <reference types="@cloudflare/workers-types" />

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Public site origin, e.g. https://leonillion.com. Falls back to the request origin. */
  APP_ORIGIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  RESEND_API_KEY?: string;
  /** e.g. "Leonillion <login@leonillion.com>" */
  EMAIL_FROM?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** "1" only for local `wrangler dev` / tests. Never set in production. */
  DEV_MODE?: string;
  /** Google AI Studio key (free tier). Without it, AI features switch off gracefully. */
  GEMINI_API_KEY?: string;
  /** Model that judges guesses missing from an answer list. */
  AI_JUDGE_MODEL?: string;
  /** Model that writes new Infinite categories. */
  AI_WRITER_MODEL?: string;
  /** Model that fact-checks new categories with Google Search. */
  AI_CHECKER_MODEL?: string;
  /** New AI categories per day (cron). */
  AI_DAILY_CATEGORIES?: string;
  /** Max AI referee calls per day across all players (cached verdicts are free). */
  AI_JUDGE_DAILY_CAP?: string;
  /** Comma-separated emails allowed into /admin. */
  ADMIN_EMAILS?: string;
}

export const SESSION_COOKIE = 'lsid';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 180; // 180 days
export const OAUTH_STATE_COOKIE = 'loauth';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json; charset=utf-8');
  if (!headers.has('cache-control')) headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function redirect(location: string, extraHeaders: [string, string][] = []): Response {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const [k, v] of extraHeaders) headers.append(k, v);
  return new Response(null, { status: 302, headers });
}

function isLocalHost(req: Request): boolean {
  const host = new URL(req.url).hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function appOrigin(env: Env, req: Request): string {
  // Local dev always uses its own origin so links/redirects stay on localhost.
  if (isLocalHost(req) || !env.APP_ORIGIN) return new URL(req.url).origin;
  return env.APP_ORIGIN.replace(/\/$/, '');
}

export function isDevRequest(env: Env, req: Request): boolean {
  // Belt and braces: dev shortcuts never work on a real domain even if DEV_MODE leaks.
  return env.DEV_MODE === '1' && isLocalHost(req);
}

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function setCookie(req: Request, name: string, value: string, maxAgeSec: number): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

/**
 * CSRF guard for state-changing requests: the browser always sends Origin on
 * cross-origin POSTs, so require it to match this site.
 */
export function assertSameOrigin(env: Env, req: Request): void {
  const origin = req.headers.get('origin');
  const allowed = new Set([new URL(req.url).origin, appOrigin(env, req)]);
  if (!origin || !allowed.has(origin)) {
    throw new HttpError(403, 'Bad origin');
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 256_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Body too large');
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

/* ---------- crypto helpers ---------- */

export function randomToken(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return base64url(buf);
}

export function base64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)));
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && EMAIL_RE.test(email) ? email : null;
}
