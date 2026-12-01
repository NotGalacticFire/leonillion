# GTA6llion

**Five prompts. Name the deepest GTA cut you know. Earn a five-star wanted level.**

GTA6llion is a mobile-first, static browser trivia game themed around late-night South Florida pirate radio and *Grand Theft Auto VI*'s sunset palette, drawing prompts from across the *Grand Theft Auto* series. Each round gives you 20 seconds to type the rarest valid answer you can pull from memory — **Familiar (25)**, **Fan Pick (50)**, **Deep Cut (75 ★)**, or **Legendary (100 ★)** — then generates a compact dispatch slip and a spoiler-free `#c=` link so a friend can play the exact same five prompts and compare sheets side by side.

No backend, accounts, API keys, or runtime network dependencies required.

---

## Local Development & Verification

```bash
npm install
npm run dev        # Start local Vite dev server
npm run validate   # Run puzzle schema, collision, tier, and source checks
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
3. Open the live URL, finish a round, tap **Challenge a friend**, and text the `#c=` link to a friend.

### Alternatives
- **Cloudflare Pages:** `npm run build && npx wrangler pages deploy dist`
- **GitHub Pages:** Works out of the box from any repo subpath because Vite builds with `base: './'` and challenge links use hash routing (`#c=...`).

---

## Adding Future Dated Editions

Launch ships with **First Dispatch** (`first-dispatch-v1`), which has `activeFrom: null` so it remains playable immediately and on subsequent days until a dated edition is scheduled.

To add a new dated edition:
1. Copy `src/data/editions/first-dispatch-v1.ts` to a new file (e.g. `src/data/editions/second-dispatch-v1.ts`).
2. Give it a unique permanent slug `id`, increment `number`, set `activeFrom: 'YYYY-MM-DD'` (local calendar date), and set `frozenAt`.
3. Never modify answer IDs or rarity tiers of an already-published edition — existing friend challenge links recompute scores from that frozen file.
4. Register the new edition in `EDITIONS` inside `src/data/editions/index.ts`.
5. Run `npm run validate` and `npm run build`.

---

## Puzzle Validation Rules

`npm run validate` (and every `npm run build`) verifies:
- Unique edition IDs, category IDs, and answer IDs matching `/^[a-z0-9-]+$/`.
- Exactly 5 categories per edition and at most one evergreen (`activeFrom: null`) edition.
- Zero colliding normalized names/aliases across answers (or between `outOfScope` hints and answers) within any category.
- Valid rarity tiers (`familiar`, `fan-pick`, `deep-cut`, `legendary`), non-empty prompts/reveals, valid `missRevealId`, and `http(s)` source URLs on every category.
- Warnings if any category lacks a `familiar` answer or a star-earning (`deep-cut` / `legendary`) answer.

---

## Credits & Asset Notes

- **Unofficial fan game.** Not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.
- **Typography:** Self-hosted open-source fonts via `@fontsource` — *Anton*, *Inter Variable*, and *IBM Plex Mono* (SIL Open Font License).
- **Visuals & Audio:** Original stylized South Florida night backdrop (`public/art/leonida-night.jpg`), inline SVG silhouettes, CSS sunset motif, and synthesized WebAudio radio chirp. Zero Rockstar logos, trademarked artwork, or ripped game audio.
