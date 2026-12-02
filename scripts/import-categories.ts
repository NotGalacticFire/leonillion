/**
 * Import a batch of categories (e.g. from Verity) into the daily question bank.
 *
 *   npm run import-categories -- path/to/batch.json
 *   npm run import-categories -- path/to/batch.json --added-on 2027-01-05
 *   npm run import-categories -- path/to/batch.json --dry-run
 *
 * - Accepts a JSON array (markdown ``` fences around it are fine).
 * - Rejects categories that fail validation, reuse an existing id, duplicate an existing
 *   prompt, or reuse answer names across a category. Good ones are imported; bad ones are
 *   listed with the reason so you can fix and re-import just those.
 * - Imported categories get `addedOn` (default: tomorrow), so days already played never change.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Answer, Category, OutOfScopeRule, Tier } from '../src/types.ts';
import { ALL_CATEGORIES, addDaysIso, formatLocalDate } from '../src/data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../src/data/categories/infinite.ts';
import { validateCategory } from '../src/game/validate.ts';
import { normalizeKey } from '../src/game/normalize.ts';

const IMPORT_DIR = path.resolve('src/data/categories/imported');
const INDEX_FILE = path.join(IMPORT_DIR, 'index.ts');
const TIERS: Tier[] = ['familiar', 'fan-pick', 'deep-cut', 'legendary'];

function fail(msg: string): never {
  console.error(`✘ ${msg}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) fail('Usage: npm run import-categories -- <batch.json> [--added-on YYYY-MM-DD] [--dry-run]');
const dryRun = args.includes('--dry-run');
const addedOnIdx = args.indexOf('--added-on');
const addedOn = addedOnIdx >= 0 ? args[addedOnIdx + 1] : addDaysIso(formatLocalDate(new Date()), 1);
if (!/^\d{4}-\d{2}-\d{2}$/.test(addedOn ?? '')) fail(`Bad --added-on date "${addedOn}"`);
if (addedOn <= formatLocalDate(new Date())) {
  fail(`--added-on must be a future date (got ${addedOn}), so today's and past dispatches don't change.`);
}

let raw = fs.readFileSync(file, 'utf8').trim();
raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (e) {
  fail(`${file} is not valid JSON: ${(e as Error).message}`);
}
if (!Array.isArray(parsed)) fail('Expected a JSON array of categories.');

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function coerce(input: Record<string, unknown>): Category {
  const answers: Answer[] = Array.isArray(input.answers)
    ? (input.answers as Record<string, unknown>[]).map((a) => ({
        id: str(a.id),
        name: str(a.name),
        aliases: Array.isArray(a.aliases) ? (a.aliases as unknown[]).map(str).filter(Boolean) : [],
        tier: (TIERS.includes(a.tier as Tier) ? a.tier : 'invalid') as Tier,
        reveal: str(a.reveal),
      }))
    : [];
  const outOfScope: OutOfScopeRule[] = Array.isArray(input.outOfScope)
    ? (input.outOfScope as Record<string, unknown>[])
        .map((r) => ({
          match: Array.isArray(r.match) ? (r.match as unknown[]).map(str).filter(Boolean) : [],
          message: str(r.message),
        }))
        .filter((r) => r.match.length && r.message)
    : [];
  const cat: Category = {
    id: str(input.id),
    era: input.era === 'gta6' ? 'gta6' : input.era === 'series' ? 'series' : ('invalid' as 'series'),
    label: str(input.label),
    prompt: str(input.prompt),
    scope: str(input.scope),
    sources: Array.isArray(input.sources) ? (input.sources as unknown[]).map(str).filter(Boolean) : [],
    missRevealId: str(input.missRevealId),
    answers,
    addedOn,
  };
  if (outOfScope.length) cat.outOfScope = outOfScope;
  return cat;
}

const existing = [...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES];
const takenIds = new Set(existing.map((c) => c.id));
const takenPrompts = new Set(existing.map((c) => normalizeKey(c.prompt)));

const accepted: Category[] = [];
const rejected: { id: string; reasons: string[] }[] = [];

for (const item of parsed as Record<string, unknown>[]) {
  const cat = coerce(item ?? {});
  const reasons: string[] = [];
  if (!cat.label) reasons.push('missing label');
  if (!cat.scope) reasons.push('missing scope');
  if (cat.answers.length < 6) reasons.push(`only ${cat.answers.length} answers (need 6+)`);
  if (takenIds.has(cat.id)) reasons.push(`id "${cat.id}" already exists`);
  if (takenPrompts.has(normalizeKey(cat.prompt))) reasons.push('same prompt as an existing category');
  for (const a of cat.answers) {
    if (!a.name) reasons.push(`answer "${a.id}" has no name`);
    if (a.tier === ('invalid' as Tier)) reasons.push(`answer "${a.id}" has an invalid tier`);
  }
  const rep = validateCategory(cat);
  reasons.push(...rep.errors.map((e) => e.replace(/^Category "[^"]+": /, '')));
  reasons.push(...rep.warnings.map((w) => w.replace(/^Category "[^"]+": /, '')));

  if (reasons.length) {
    rejected.push({ id: cat.id || '(no id)', reasons });
  } else {
    accepted.push(cat);
    takenIds.add(cat.id);
    takenPrompts.add(normalizeKey(cat.prompt));
  }
}

for (const c of accepted) {
  console.log(`✓ ${c.id} (${c.era}, ${c.answers.length} answers): ${c.prompt}`);
}
for (const r of rejected) {
  console.log(`✘ ${r.id}\n    - ${r.reasons.join('\n    - ')}`);
}
console.log(`\n${accepted.length} accepted, ${rejected.length} rejected. Joins the daily rotation on ${addedOn}.`);

if (dryRun || accepted.length === 0) {
  if (dryRun) console.log('(dry run: nothing written)');
  process.exit(rejected.length && !accepted.length ? 1 : 0);
}

const batchName = `batch-${addedOn}-${Date.now().toString(36)}`;
fs.writeFileSync(path.join(IMPORT_DIR, `${batchName}.json`), JSON.stringify(accepted, null, 2) + '\n');

const index = fs.readFileSync(INDEX_FILE, 'utf8');
const varName = batchName.replace(/[^a-z0-9]/gi, '_');
const importLine = `import ${varName} from './${batchName}.json' with { type: 'json' };\n`;
const withImport = index.replace('// IMPORTED-BATCHES-START', `${importLine}// IMPORTED-BATCHES-START`);
const updated = withImport.replace(
  /export const IMPORTED_CATEGORIES: Category\[\] = \[([\s\S]*?)\];/,
  (_m, inner: string) => {
    const items = inner.trim() ? `${inner.trim().replace(/,$/, '')},\n  ` : '';
    return `export const IMPORTED_CATEGORIES: Category[] = [\n  ${items}...(${varName} as Category[]),\n];`;
  }
);
fs.writeFileSync(INDEX_FILE, updated);
console.log(`\nWrote src/data/categories/imported/${batchName}.json. Next: npm run validate && npm test, then commit + push.`);
