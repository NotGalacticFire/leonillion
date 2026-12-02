# Leonillion

**Five prompts. Name the deepest GTA cut you know. Earn a five-star wanted level.**

Leonillion is a mobile-first, static daily browser trivia game themed around *Grand Theft Auto VI*'s State of Leonida and late-night South Florida pirate radio, drawing prompts from **both GTA VI–only categories and the entire GTA series**. Each round gives you 20 seconds to type the rarest valid answer you know — triggering an interactive **Leonida Heat Run** radar animation from **Ocean Beach Strip (Familiar · +25)** to **Leonida Keys Causeway (Fan Pick · +50)**, **Grassrivers Blackwater (Deep Cut · +75 ★)**, and **Mount Kalaga Off-Grid (Legendary · +100 ★)** — before generating a dispatch slip and spoiler-free `#c=` friend challenge link.

- **Auto-updates every day once live:** Deterministically generates a new 5-prompt Daily Dispatch (`Dispatch #001`, `#002`, `#003`, …) every local calendar day from a verified 15-category bank (**1 GTA VI–only category + 4 All-GTA categories**, zero consecutive-day repeats), complete with a live midnight countdown and automatic day-rollover detection.
- **Saves with cookies + `localStorage`:** Persists your active timed round, completed daily dispatches, daily streak, best score, and mute preference in first-party cookies (`leonillion_prefs`, `leonillion_run`, `leonillion_stats`) mirrored with `localStorage`.
- **Accounts & Infinite Mode:** optional sign-in (Google or emailed link) syncs stats across devices; a one-time $5 Stripe purchase unlocks Infinite Mode on the account. Runs on Cloudflare Workers + D1 (free tier).

---

## Local Development & Verification

```bash
npm install
npm start          # Game + accounts + local database at http://localhost:4173 (dev sign-in & fake checkout)
npm run validate   # Validate the category bank + 30 days of dispatches
npm test           # Vitest unit tests
npm run build      # Validate + type-check (game and server) + production build -> dist/
npm run e2e        # Playwright E2E suite (desktop Chromium + iPhone 13 WebKit) against the real Worker
```

## Launching & Updating

- **First launch on leonillion.com:** follow [docs/SETUP.md](docs/SETUP.md) (Cloudflare, Stripe, Google, Resend, GitHub; all free tiers).
- **Updating the game:** see [docs/UPDATING.md](docs/UPDATING.md). In short: edit, `npm start` to try it, `git push`. GitHub runs every test and deploys automatically only if they pass.

## Credits & Asset Notes

- **Unofficial fan game.** Not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.
- **Typography:** Self-hosted open-source fonts via `@fontsource` — *Anton*, *Inter Variable*, and *IBM Plex Mono* (SIL Open Font License).
- **Visuals & Audio:** Original stylized South Florida twilight artwork (`public/art/leonida-night.jpg`), inline SVG silhouettes, CSS Leonida Heat Radar visuals, and synthesized WebAudio FM ticks & radio chirp. Zero Rockstar logos, trademarked artwork, or ripped game audio.
