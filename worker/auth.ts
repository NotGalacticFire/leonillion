import {
  type Env,
  HttpError,
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  appOrigin,
  isDevRequest,
  json,
  normalizeEmail,
  nowSec,
  randomToken,
  readCookie,
  readJson,
  redirect,
  setCookie,
  sha256Hex,
} from './lib.ts';

export interface User {
  id: string;
  email: string;
  name: string | null;
}

const LOGIN_TOKEN_TTL_SEC = 15 * 60;
const MAX_LOGIN_EMAILS_PER_HOUR = 5;
const ALLOWED_NEXT = new Set(['', 'infinite']);

function safeNext(raw: unknown): string {
  return typeof raw === 'string' && ALLOWED_NEXT.has(raw) ? raw : '';
}

function landingUrl(env: Env, req: Request, next: string, extra = 'signedin=1'): string {
  const params = new URLSearchParams(extra);
  if (next) params.set('next', next);
  return `${appOrigin(env, req)}/?${params.toString()}`;
}

/* ---------------- sessions ---------------- */

export async function getSessionUser(env: Env, req: Request): Promise<User | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(await sha256Hex(token), nowSec())
    .first<User>();
  return row ?? null;
}

export async function requireUser(env: Env, req: Request): Promise<User> {
  const user = await getSessionUser(env, req);
  if (!user) throw new HttpError(401, 'Sign in first');
  return user;
}

async function createSessionCookie(env: Env, req: Request, userId: string): Promise<string> {
  const token = randomToken();
  const now = nowSec();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  )
    .bind(await sha256Hex(token), userId, now, now + SESSION_TTL_SEC)
    .run();
  // Opportunistic cleanup keeps the table small without a cron job.
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now).run();
  return setCookie(req, SESSION_COOKIE, token, SESSION_TTL_SEC);
}

export async function logout(env: Env, req: Request): Promise<Response> {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  }
  return json({ ok: true }, { headers: { 'set-cookie': setCookie(req, SESSION_COOKIE, '', 0) } });
}

async function findOrCreateUser(
  env: Env,
  email: string,
  opts: { name?: string | null; googleSub?: string } = {}
): Promise<User> {
  if (opts.googleSub) {
    const bySub = await env.DB.prepare('SELECT id, email, name FROM users WHERE google_sub = ?')
      .bind(opts.googleSub)
      .first<User>();
    if (bySub) return bySub;
  }

  const byEmail = await env.DB.prepare('SELECT id, email, name FROM users WHERE email = ?')
    .bind(email)
    .first<User>();
  if (byEmail) {
    // Same verified email => same person. Link Google so either sign-in method works.
    if (opts.googleSub) {
      await env.DB.prepare('UPDATE users SET google_sub = ?, name = COALESCE(name, ?) WHERE id = ?')
        .bind(opts.googleSub, opts.name ?? null, byEmail.id)
        .run();
    }
    return byEmail;
  }

  const user: User = { id: crypto.randomUUID(), email, name: opts.name ?? null };
  await env.DB.prepare(
    'INSERT INTO users (id, email, name, google_sub, created_at) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(user.id, email, user.name, opts.googleSub ?? null, nowSec())
    .run();
  return user;
}

/* ---------------- Google ---------------- */

export function googleEnabled(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function googleRedirectUri(env: Env, req: Request): string {
  return `${appOrigin(env, req)}/api/auth/google/callback`;
}

export function startGoogle(env: Env, req: Request): Response {
  if (!googleEnabled(env)) throw new HttpError(503, 'Google sign-in is not configured');
  const next = safeNext(new URL(req.url).searchParams.get('next'));
  const state = randomToken(24);
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(env, req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, [
    ['set-cookie', setCookie(req, OAUTH_STATE_COOKIE, `${state}|${next}`, 600)],
  ]);
}

export async function finishGoogle(env: Env, req: Request): Promise<Response> {
  if (!googleEnabled(env)) throw new HttpError(503, 'Google sign-in is not configured');
  const url = new URL(req.url);
  const [expectedState, rawNext = ''] = (readCookie(req, OAUTH_STATE_COOKIE) ?? '').split('|');
  const next = safeNext(rawNext);
  const clearState: [string, string] = ['set-cookie', setCookie(req, OAUTH_STATE_COOKIE, '', 0)];
  const fail = (reason: string) =>
    redirect(landingUrl(env, req, next, `signin_error=${encodeURIComponent(reason)}`), [clearState]);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (url.searchParams.get('error')) return fail('Google sign-in was cancelled.');
  if (!code || !state || !expectedState || state !== expectedState) {
    return fail('Sign-in expired. Please try again.');
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(env, req),
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return fail('Google sign-in failed. Please try again.');
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) return fail('Google sign-in failed. Please try again.');

  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) return fail('Google sign-in failed. Please try again.');
  const info = (await infoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  const email = normalizeEmail(info.email);
  if (!info.sub || !email || info.email_verified !== true) {
    return fail('Your Google account has no verified email.');
  }

  const user = await findOrCreateUser(env, email, { name: info.name ?? null, googleSub: info.sub });
  const cookie = await createSessionCookie(env, req, user.id);
  return redirect(landingUrl(env, req, next), [clearState, ['set-cookie', cookie]]);
}

/* ---------------- Email magic link ---------------- */

export function emailEnabled(env: Env, req: Request): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM) || isDevRequest(env, req);
}

export async function requestEmailLink(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ email?: unknown; next?: unknown }>(req);
  const email = normalizeEmail(body.email);
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  const next = safeNext(body.next);
  if (!emailEnabled(env, req)) throw new HttpError(503, 'Email sign-in is not configured');

  const now = nowSec();
  const recent = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?'
  )
    .bind(email, now - 3600)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= MAX_LOGIN_EMAILS_PER_HOUR) {
    throw new HttpError(429, 'Too many sign-in emails. Try again in an hour.');
  }

  const token = randomToken();
  await env.DB.prepare(
    'INSERT INTO login_tokens (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)'
  )
    .bind(await sha256Hex(token), email, now, now + LOGIN_TOKEN_TTL_SEC)
    .run();
  await env.DB.prepare('DELETE FROM login_tokens WHERE expires_at < ?').bind(now - 86_400).run();

  // The token lives in the URL fragment, so it never reaches server logs, and the
  // page redeems it with a POST, so email link scanners can't burn it by prefetching.
  const hash = new URLSearchParams({ login: token });
  if (next) hash.set('next', next);
  const link = `${appOrigin(env, req)}/#${hash.toString()}`;

  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    // Local dev only (emailEnabled guarantees this): hand the link back instead of emailing it.
    return json({ ok: true, devLink: link });
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [email],
      subject: 'Your Leonillion sign-in link',
      text: `Tap to sign in to Leonillion:\n\n${link}\n\nThis link expires in 15 minutes. If you didn't ask for it, ignore this email.`,
      html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5">
        <p>Tap the button to sign in to <strong>Leonillion</strong>.</p>
        <p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#6b2a8c;color:#fff;text-decoration:none;font-weight:700">Sign in</a></p>
        <p style="color:#666;font-size:13px">This link expires in 15 minutes. If you didn't ask for it, you can ignore this email.</p>
      </div>`,
    }),
  });
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    throw new HttpError(502, 'Could not send the email. Try again shortly.');
  }
  return json({ ok: true });
}

export async function redeemEmailLink(env: Env, req: Request): Promise<Response> {
  const body = await readJson<{ token?: unknown }>(req);
  if (typeof body.token !== 'string' || body.token.length > 100) {
    throw new HttpError(400, 'Invalid sign-in link.');
  }
  const now = nowSec();
  const hash = await sha256Hex(body.token);
  // Atomically claim the token so it can only ever be used once.
  const claimed = await env.DB.prepare(
    `UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
     RETURNING email`
  )
    .bind(now, hash, now)
    .first<{ email: string }>();
  if (!claimed) throw new HttpError(400, 'This sign-in link expired or was already used.');

  const user = await findOrCreateUser(env, claimed.email);
  const cookie = await createSessionCookie(env, req, user.id);
  return json({ ok: true }, { headers: { 'set-cookie': cookie } });
}

/** Local dev / E2E only: sign in as any email without Google or a real inbox. */
export async function devLogin(env: Env, req: Request): Promise<Response> {
  if (!isDevRequest(env, req)) throw new HttpError(404, 'Not found');
  const body = await readJson<{ email?: unknown }>(req);
  const email = normalizeEmail(body.email);
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  const user = await findOrCreateUser(env, email);
  const cookie = await createSessionCookie(env, req, user.id);
  return json({ ok: true }, { headers: { 'set-cookie': cookie } });
}
