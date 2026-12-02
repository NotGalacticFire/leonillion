# Launching leonillion.com (one-time setup)

Everything here is free except Stripe's card fee (2.9% + 30¢ per sale, so a $5 unlock pays you about $4.55).
There are no monthly bills.

| Service | What it does | Free tier |
|---|---|---|
| Cloudflare Workers | Hosts the game + `/api` | Game files unlimited; 100,000 API calls/day |
| Cloudflare D1 | Database: accounts, purchases, stats | 5 GB, 5M reads/day |
| Google Cloud | "Continue with Google" | Free |
| Resend | Sends email sign-in links | 3,000 emails/month (100/day) |
| GitHub | Stores the code, runs tests, auto-deploys | Free |
| Stripe | Takes the $5 payment | No monthly fee |

Do the steps in order. Commands run from the project folder.

---

## 1. Cloudflare + your domain

1. Create a free account at <https://dash.cloudflare.com/sign-up>.
2. **Add leonillion.com to Cloudflare:** dashboard → *Add a domain* → `leonillion.com` → Free plan.
   - Bought the domain **through Cloudflare**? It's already there; skip this.
   - Bought it **somewhere else** (Namecheap, GoDaddy, Porkbun…)? Cloudflare shows two nameservers. At your registrar, replace the domain's nameservers with those two. It usually goes active within an hour.
3. Log in from the terminal and create the database:
   ```bash
   npx wrangler login
   npx wrangler d1 create leonillion
   ```
   Copy the `database_id` it prints into `wrangler.jsonc` (replace `00000000-0000-0000-0000-000000000000`).
4. First deploy (creates the Worker and attaches leonillion.com + www.leonillion.com):
   ```bash
   npm run deploy
   ```
   The site is now live at https://leonillion.com. Daily mode works; sign-in and payments come next.

## 2. Stripe (payments)

1. Create an account at <https://dashboard.stripe.com/register>. Leave it in **Test mode** for now (toggle top-right).
2. **Developers → API keys** → copy the **Secret key** (`sk_test_…`):
   ```bash
   npx wrangler secret put STRIPE_SECRET_KEY
   ```
3. **Developers → Webhooks → Add endpoint**
   - URL: `https://leonillion.com/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`
   - Copy the **Signing secret** (`whsec_…`):
   ```bash
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```
4. Test a purchase on the live site with card `4242 4242 4242 4242`, any future date, any CVC.
5. **Going live:** finish Stripe's account activation, switch to Live mode, and repeat steps 2–3 with the live keys
   (live mode has its own webhook endpoint and signing secret).

Refunds: refund in the Stripe dashboard. A full refund removes that player's unlock automatically.

## 3. Google sign-in

1. <https://console.cloud.google.com> → create a project named "Leonillion".
2. **APIs & Services → OAuth consent screen**: External, app name "Leonillion", your support email,
   authorized domain `leonillion.com`. Scopes: just the defaults (email, profile, openid). Publish the app.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized JavaScript origins: `https://leonillion.com`
   - Authorized redirect URIs: `https://leonillion.com/api/auth/google/callback`
4. Save the two values:
   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```

## 4. Email sign-in links (Resend)

1. Sign up at <https://resend.com>.
2. **Domains → Add domain** → `leonillion.com`. Use the one-click Cloudflare option (or copy the DNS records
   into Cloudflare → DNS). Wait until it shows *Verified*.
3. **API Keys → Create** (permission: Sending access):
   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```
   Emails come from `login@leonillion.com` (change `EMAIL_FROM` in `wrangler.jsonc` if you like).

The "Continue with Google" button and email form only appear once their secrets are set, so you can launch
with just one of them.

## 5. AI referee + daily AI categories (free Gemini)

1. Create a key at <https://aistudio.google.com/apikey> in a project **without billing** (billing-enabled
   projects use prepaid credit instead of the free tier).
2. `pbpaste | npx wrangler secret put GEMINI_API_KEY` (copy the key first). For local testing, also put
   `GEMINI_API_KEY=...` in `.dev.vars` (git ignores it).
3. Admin page access: `echo "you@example.com" | npx wrangler secret put ADMIN_EMAILS`, then sign in on the
   site with that email and open https://leonillion.com/admin.

Models are set in `wrangler.jsonc` (`AI_*_MODEL`, comma-separated fallbacks). New categories are written
from GTA wiki list pages and checked against the same page, once a day (cron) or via the admin page.

## 6. GitHub auto-deploy

1. Create an **empty private** repository at <https://github.com/new> (no README/licence).
2. Push this project:
   ```bash
   git remote add origin https://github.com/<you>/leonillion.git
   git push -u origin main
   ```
3. Create a Cloudflare API token: dashboard → *My Profile → API Tokens → Create Token* → template
   **Edit Cloudflare Workers** → also add permission *Account → D1 → Edit* → Create. Copy it.
4. Your **Account ID** is on the right side of the Cloudflare dashboard's *Workers & Pages* overview.
5. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN` = the token
   - `CLOUDFLARE_ACCOUNT_ID` = the account id

From now on every `git push` to `main` runs all tests and, if they pass, deploys. See [UPDATING.md](UPDATING.md).

---

## Checking it works

- https://leonillion.com/api/me shows `"google": true, "email": true` once both sign-in methods are set up.
- Cloudflare dashboard → Workers → leonillion → **Logs** shows errors (e.g. a mistyped secret).
- Look at the database: Cloudflare dashboard → *Storage & Databases → D1 → leonillion → Console*, e.g.
  `SELECT email, created_at FROM users ORDER BY created_at DESC LIMIT 20;`
  `SELECT COUNT(*) FROM purchases WHERE refunded_at IS NULL;`
