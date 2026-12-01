# Leonillion

**Five prompts. Name the deepest GTA cut you know. Earn a five-star wanted level.**

Leonillion is a mobile-first, static daily browser trivia game themed around *Grand Theft Auto VI*'s State of Leonida and late-night South Florida pirate radio, drawing prompts from **both GTA VI–only categories and the entire GTA series**. Each round gives you 20 seconds to type the rarest valid answer you know — triggering an interactive **Leonida Heat Run** radar animation from **Ocean Beach Strip (Familiar · +25)** to **Leonida Keys Causeway (Fan Pick · +50)**, **Grassrivers Blackwater (Deep Cut · +75 ★)**, and **Mount Kalaga Off-Grid (Legendary · +100 ★)** — before generating a dispatch slip and spoiler-free `#c=` friend challenge link.

- **Auto-updates every day once live:** Deterministically generates a new 5-prompt Daily Dispatch (`Dispatch #001`, `#002`, `#003`, …) every local calendar day from a verified 15-category bank (**1 GTA VI–only category + 4 All-GTA categories**, zero consecutive-day repeats), complete with a live midnight countdown and automatic day-rollover detection.
- **Saves with cookies + `localStorage`:** Persists your active timed round, completed daily dispatches, daily streak, best score, and mute preference in first-party cookies (`leonillion_prefs`, `leonillion_run`, `leonillion_stats`) mirrored with `localStorage`.
- **Zero backend, API keys, or runtime network dependencies.**

---

## Local Development & Verification

```bash
npm install
npm run dev        # Start local Vite dev server
npm run validate   # Validate all 15 categories + 30 consecutive daily dispatches
npm test           # Run Vitest unit tests
npm run build      # Validate puzzles + TypeScript check + production build -> dist/
npm run preview    # Serve production build locally at http://localhost:4173
npm run e2e        # Run Playwright E2E suite (desktop Chromium + iPhone 13 WebKit)
```

---

## Fastest Free Static-Host Deployment

### Fastest (drag-and-drop, ~30 seconds): Netlify Drop
1. Run `npm run build` to generate `dist/`.
2. Open [https://app.netlify.com/drop](https://app.netlify.com/drop) and drag the `dist/` folder onto the page.
3. Once live, Leonillion automatically rolls over to a fresh Daily Dispatch every day at local midnight without any redeploy.

### Alternatives
- **Cloudflare Pages:** `npm run build && npx wrangler pages deploy dist`
- **GitHub Pages:** Works out of the box from any repo subpath because Vite builds with `base: './'` and challenge links use hash routing (`#c=...`).

---

## Expanding the Category Bank or Adding Custom Date Overrides

- Add new GTA VI–only categories to `src/data/categories/gta6.ts` (`era: 'gta6'`) or All-GTA categories to `src/data/categories/series.ts` (`era: 'series'`).
- To pin a special hand-crafted edition to a specific date (`YYYY-MM-DD`), add it to `CUSTOM_EDITIONS` in `src/data/editions/index.ts`.
- Never edit answer IDs or rarity tiers of already-published categories — existing `#c=` friend challenge links recompute scores locally from frozen puzzle data.
- Run `npm run validate` and `npm run build` to verify zero collisions, valid tiers, balanced rarity, and valid `http(s)` source URLs.

---

## Credits & Asset Notes

- **Unofficial fan game.** Not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.
- **Typography:** Self-hosted open-source fonts via `@fontsource` — *Anton*, *Inter Variable*, and *IBM Plex Mono* (SIL Open Font License).
- **Visuals & Audio:** Original stylized South Florida twilight artwork (`public/art/leonida-night.jpg`), inline SVG silhouettes, CSS Leonida Heat Radar visuals, and synthesized WebAudio FM ticks & radio chirp. Zero Rockstar logos, trademarked artwork, or ripped game audio.
