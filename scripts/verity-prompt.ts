/**
 * Prints the prompt to give Verity (or any strong AI) to write new Leonillion
 * categories in the exact format the game imports.
 *
 *   npm run verity-prompt > verity-prompt.txt
 *   npm run verity-prompt -- 20        # ask for 20 categories (default 15)
 *
 * The prompt lists every category already in the game so Verity doesn't repeat them.
 */
import { ALL_CATEGORIES, formatLocalDate } from '../src/data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../src/data/categories/infinite.ts';

const count = Number(process.argv[2]) || 15;
const today = formatLocalDate(new Date());
const existing = [...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES]
  .map((c) => `- ${c.id} (${c.era}): ${c.prompt}`)
  .join('\n');

const prompt = `You are writing trivia categories for Leonillion, a daily Grand Theft Auto trivia game.
Today is ${today}.

## How the game works
Each round shows one prompt (e.g. "Name a radio station from GTA: San Andreas."). The player has
20 seconds to type ONE answer. Rarer valid answers score more:
- familiar = 25 pts (most fans say it first)
- fan-pick = 50 pts (fans know it, but it isn't the first thing they'd say)
- deep-cut = 75 pts + a wanted star (only dedicated players remember it)
- legendary = 100 pts + a wanted star (the deepest, most satisfying answer)
Any answer NOT in your list is marked WRONG, so each category must be a closed set
and your list must contain EVERY valid answer.

## Write ${count} NEW categories
Quality bar (players pay for this, so it matters):
1. Closed, well-documented sets of 8–30 answers where a fan can name several from memory.
   Good: "Name a gang in GTA: San Andreas." Bad: "Name a car" (thousands), "Name a mission" (too many).
2. Variety: spread across GTA III, Vice City, San Andreas, Liberty City Stories, Vice City Stories,
   GTA IV (+ The Lost and Damned, The Ballad of Gay Tony), Chinatown Wars, GTA V, GTA Online, and GTA VI.
   Mix types: characters, places, businesses, radio/DJs/songs, vehicles of a specific class,
   weapons, gangs, missions of a specific strand, side activities, collectibles, in-game brands.
3. About 1 in 3 categories should be GTA VI (era "gta6"). Use only facts confirmed by Rockstar
   (trailers, official site, or the released game). No leaks or rumours.
4. Every fact must be accurate. If you are not certain an answer belongs, leave it out or
   make the category narrower. Double-check names and spellings against the GTA wiki.
5. Prompts start with "Name a/an …", end with a period, and fit on one line (max ~80 chars).

Do NOT repeat or closely overlap these existing categories:
${existing}

## Output format
Return ONLY a JSON array (no markdown, no commentary). Each element:
{
  "id": "kebab-case-unique-id",          // a-z, 0-9, hyphens; not one of the ids above
  "era": "series" | "gta6",               // "gta6" only if the whole category is about GTA VI
  "label": "Short Title",                 // 2–4 words, shown above the prompt
  "prompt": "Name a … .",
  "scope": "One sentence saying exactly what counts and what doesn't.",
  "sources": ["https://…"],               // 1–3 reference URLs (GTA wiki / Wikipedia / rockstargames.com)
  "missRevealId": "answer-id",            // the answer shown when a player misses: a fun, memorable one
  "answers": [
    {
      "id": "kebab-case-id",              // unique within the category
      "name": "Canonical Name",
      "aliases": ["nickname", "short form", "common misspelling"],
      "tier": "familiar" | "fan-pick" | "deep-cut" | "legendary",
      "reveal": "One surprising, true fact about this answer (max ~160 characters)."
    }
  ],
  "outOfScope": [                         // optional: near-misses players will type
    { "match": ["wrong answer", "another"], "message": "Friendly explanation of why it doesn't count." }
  ]
}

Rules the importer enforces (it rejects categories that break them):
- At least 1 "familiar" answer and at least 1 "deep-cut" or "legendary" answer.
  Aim for roughly 30% familiar, 30% fan-pick, 25% deep-cut, 15% legendary.
- Aliases: include what real players type (first names, surnames, nicknames, with/without "the",
  numbers as digits and words, common misspellings). Capitalisation, punctuation, accents and a
  leading "the" are ignored automatically, and 1–2 letter typos are forgiven, so don't list those.
- No two answers in a category may share a name or alias (after ignoring case/punctuation).
- outOfScope terms must not also be valid answers.
- Every reveal is a different, specific fact, not "this is a character in GTA".

Before answering, silently re-check every answer and tier. Then output the JSON array only.`;

console.log(prompt);
