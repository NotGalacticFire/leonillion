# Updating Leonillion

The short version: **edit → `npm start` to try it → `git push`.** GitHub runs every test and, if they
all pass, the update is live on leonillion.com about 5 minutes later. If a test fails, nothing is
deployed and the site keeps running the previous version. You'll get an email from GitHub saying why.

## Try changes locally

```bash
npm start            # http://localhost:4173: the real game + accounts + database, on your machine
```

Locally, sign-in emails aren't sent: after you press *Send*, a **[dev] Open sign-in link** appears instead.
Buying Infinite uses a fake checkout that unlocks instantly without charging anything. Neither shortcut
works on leonillion.com.

For hot reload while restyling: run `npm run dev:api` in one terminal and `npm run dev` in another,
then open the URL Vite prints.

## Add or edit questions

| What | File |
|---|---|
| GTA VI–only categories | `src/data/categories/gta6.ts` (`era: 'gta6'`) |
| Whole-series categories | `src/data/categories/series.ts` (`era: 'series'`) |
| A hand-made dispatch for a specific date | `CUSTOM_EDITIONS` in `src/data/editions/index.ts` |

New categories are picked up automatically by the daily dispatches (from their `addedOn` date) **and**
Infinite Mode; the paywall's category/answer counts update by themselves.

Rules that keep old share links and stats correct:
- **Give every new category `addedOn: 'YYYY-MM-DD'` set to a future date** (tomorrow is fine). It joins the
  daily rotation from that day, so days people already played never change. `npm run validate` refuses a new
  category without it. (Infinite Mode can use it straight away.)
- **Never delete a category,** and never change or delete an existing answer's `id` or `tier`. Fix a typo in
  `name`, or add aliases, freely.
- Every category needs at least one `familiar` answer and one `deep-cut` or `legendary` answer.
- Check your work with `npm run validate` (fast) and `npm test`.

Then:
```bash
git add -A
git commit -m "Add GTA VI weapons category"
git push
```

## Add a batch from Verity (or any AI)

1. `npm run verity-prompt > prompt.txt` and give it to Verity (the prompt lists existing categories so it won't repeat them).
2. Save its JSON reply anywhere, e.g. `docs/batch.json`.
3. `npm run import-categories -- docs/batch.json` (add `--dry-run` first to preview). Bad categories are listed with reasons.
4. `npm run validate && npm test`, then commit and push.

## AI-written Infinite categories and referee answers

Review or remove them at https://leonillion.com/admin (see SETUP.md for access). The referee only adds
answers that were missing from a list; delete any it got wrong on the same page.

## Change the price

Edit `INFINITE_PRICE_CENTS` in `src/config/monetization.ts` (e.g. `299` for $2.99). The button labels
and what Stripe charges both come from that one number. People who already paid keep their unlock.

## Change the database

Never edit `migrations/0001_accounts.sql` after launch. Add a new file such as
`migrations/0002_add_nickname.sql`. Deploys apply new migrations automatically (and `npm start` applies
them locally).

## Undo a bad update

- Quickest: Cloudflare dashboard → *Workers & Pages → leonillion → Deployments* → **Rollback** on the last good one.
- Then fix it in code (or `git revert <commit>` and push) so the next deploy doesn't bring it back.

## Where things live

| Path | What |
|---|---|
| `src/` | The game that runs in the browser |
| `src/account/client.ts` | Sign-in, purchase and stats-sync calls from the browser |
| `worker/` | The server: sign-in (`auth.ts`), Stripe (`stripe.ts`), routes (`index.ts`) |
| `src/game/statsMerge.ts` | How stats from two devices combine (used by both sides) |
| `migrations/` | Database tables |
| `wrangler.jsonc` | Cloudflare settings (domain, database, public settings) |
| `.github/workflows/deploy.yml` | Test-then-deploy pipeline |
