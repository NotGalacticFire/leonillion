import {
  INFINITE_PRICE_CENTS,
  INFINITE_PRICE_CURRENCY,
  INFINITE_PRODUCT_ID,
  INFINITE_PRODUCT_NAME,
} from '../src/config/monetization.ts';
import type { User } from './auth.ts';
import {
  type Env,
  HttpError,
  appOrigin,
  hmacSha256Hex,
  isDevRequest,
  json,
  nowSec,
  readJson,
  redirect,
  timingSafeEqual,
} from './lib.ts';

const STRIPE_API = 'https://api.stripe.com/v1';
const WEBHOOK_TOLERANCE_SEC = 300;

interface StripeCheckoutSession {
  id: string;
  object: 'checkout.session';
  client_reference_id: string | null;
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  amount_total: number | null;
  currency: string | null;
  payment_intent: string | null;
  metadata: Record<string, string> | null;
}

export async function hasInfinite(env: Env, userId: string): Promise<boolean> {
  const row = await env.DB.prepare(
    'SELECT 1 AS ok FROM purchases WHERE user_id = ? AND product = ? AND refunded_at IS NULL LIMIT 1'
  )
    .bind(userId, INFINITE_PRODUCT_ID)
    .first();
  return Boolean(row);
}

async function stripeFetch<T>(env: Env, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${STRIPE_API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'content-type': 'application/x-www-form-urlencoded',
      ...(init.headers ?? {}),
    },
  });
  const body = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) {
    console.error('Stripe error', res.status, body.error?.message);
    throw new HttpError(502, 'Payment provider error. Please try again.');
  }
  return body;
}

/** Records a paid Infinite purchase. Safe to call many times for the same session. */
async function grantFromSession(env: Env, session: StripeCheckoutSession): Promise<boolean> {
  const userId = session.client_reference_id;
  if (
    !userId ||
    session.payment_status !== 'paid' ||
    session.metadata?.product !== INFINITE_PRODUCT_ID
  ) {
    return false;
  }
  const userExists = await env.DB.prepare('SELECT 1 AS ok FROM users WHERE id = ?').bind(userId).first();
  if (!userExists) {
    console.error('Paid session for unknown user', session.id);
    return false;
  }
  await env.DB.prepare(
    `INSERT OR IGNORE INTO purchases (id, user_id, product, amount, currency, payment_intent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      session.id,
      userId,
      INFINITE_PRODUCT_ID,
      session.amount_total ?? INFINITE_PRICE_CENTS,
      session.currency ?? INFINITE_PRICE_CURRENCY,
      session.payment_intent,
      nowSec()
    )
    .run();
  return true;
}

export async function createCheckout(env: Env, req: Request, user: User): Promise<Response> {
  if (await hasInfinite(env, user.id)) {
    return json({ alreadyOwned: true });
  }
  const origin = appOrigin(env, req);

  if (!env.STRIPE_SECRET_KEY) {
    if (isDevRequest(env, req)) {
      return json({ url: `${origin}/api/dev/fake-checkout` });
    }
    throw new HttpError(503, 'Payments are not configured yet.');
  }

  const params = new URLSearchParams({
    mode: 'payment',
    client_reference_id: user.id,
    customer_email: user.email,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': INFINITE_PRICE_CURRENCY,
    'line_items[0][price_data][unit_amount]': String(INFINITE_PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': INFINITE_PRODUCT_NAME,
    'metadata[product]': INFINITE_PRODUCT_ID,
    'metadata[user_id]': user.id,
    'payment_intent_data[metadata][product]': INFINITE_PRODUCT_ID,
    'payment_intent_data[metadata][user_id]': user.id,
    allow_promotion_codes: 'true',
    success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?checkout=cancel`,
  });
  const session = await stripeFetch<{ url: string }>(env, '/checkout/sessions', {
    method: 'POST',
    body: params,
  });
  return json({ url: session.url });
}

/**
 * Called by the success page right after Stripe redirects back, so the unlock is
 * instant even if the webhook is a few seconds behind. The webhook remains the
 * backstop (e.g. if the player closes the tab before the redirect).
 */
export async function confirmCheckout(env: Env, req: Request, user: User): Promise<Response> {
  const body = await readJson<{ sessionId?: unknown }>(req);
  const sessionId = body.sessionId;
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]{1,200}$/.test(sessionId)) {
    throw new HttpError(400, 'Invalid checkout session.');
  }
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Payments are not configured yet.');
  const session = await stripeFetch<StripeCheckoutSession>(
    env,
    `/checkout/sessions/${encodeURIComponent(sessionId)}`
  );
  if (session.client_reference_id !== user.id) {
    throw new HttpError(403, 'This purchase belongs to a different account.');
  }
  await grantFromSession(env, session);
  return json({ infiniteUnlocked: await hasInfinite(env, user.id) });
}

async function verifyStripeSignature(env: Env, header: string | null, payload: string): Promise<boolean> {
  if (!header || !env.STRIPE_WEBHOOK_SECRET) return false;
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=');
    if (k === 't') timestamp = v;
    if (k === 'v1' && v) signatures.push(v);
  }
  const ts = Number(timestamp);
  if (!ts || Math.abs(nowSec() - ts) > WEBHOOK_TOLERANCE_SEC) return false;
  const expected = await hmacSha256Hex(env.STRIPE_WEBHOOK_SECRET, `${timestamp}.${payload}`);
  return signatures.some((sig) => timingSafeEqual(sig, expected));
}

export async function stripeWebhook(env: Env, req: Request): Promise<Response> {
  const payload = await req.text();
  if (!(await verifyStripeSignature(env, req.headers.get('stripe-signature'), payload))) {
    return json({ error: 'Bad signature' }, { status: 400 });
  }
  const event = JSON.parse(payload) as { type: string; data: { object: Record<string, unknown> } };

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await grantFromSession(env, event.data.object as unknown as StripeCheckoutSession);
      break;
    case 'charge.refunded': {
      const charge = event.data.object as { payment_intent?: string; refunded?: boolean };
      // Only a full refund removes the unlock; partial refunds (goodwill credits) keep it.
      if (charge.refunded && charge.payment_intent) {
        await env.DB.prepare(
          'UPDATE purchases SET refunded_at = ? WHERE payment_intent = ? AND refunded_at IS NULL'
        )
          .bind(nowSec(), charge.payment_intent)
          .run();
      }
      break;
    }
    default:
      break;
  }
  return json({ received: true });
}

/** Local dev / E2E only: pretend Stripe took the payment and redirect back like Stripe would. */
export async function devFakeCheckout(env: Env, req: Request, user: User): Promise<Response> {
  if (!isDevRequest(env, req)) throw new HttpError(404, 'Not found');
  await env.DB.prepare(
    `INSERT OR IGNORE INTO purchases (id, user_id, product, amount, currency, payment_intent, created_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`
  )
    .bind(`dev_${crypto.randomUUID()}`, user.id, INFINITE_PRODUCT_ID, INFINITE_PRICE_CENTS, INFINITE_PRICE_CURRENCY, nowSec())
    .run();
  return redirect(`${appOrigin(env, req)}/?checkout=success`);
}
