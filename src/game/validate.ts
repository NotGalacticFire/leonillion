import type { Category, Edition, Tier } from '../types.ts';
import { normalizeKey } from './normalize.ts';
import { VALID_TIERS } from './scoring.ts';

const ID_RE = /^[a-z0-9-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateCategory(cat: Category, prefix = ''): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cLabel = `${prefix}Category "${cat.id}"`;

  if (!ID_RE.test(cat.id)) {
    errors.push(`${cLabel}: id must match /^[a-z0-9-]+$/.`);
  }

  if (cat.era !== 'gta6' && cat.era !== 'series') {
    errors.push(`${cLabel}: invalid era "${String(cat.era)}".`);
  }

  if (!cat.prompt || !cat.prompt.trim()) {
    errors.push(`${cLabel}: empty prompt.`);
  }

  if (!Array.isArray(cat.sources) || cat.sources.length === 0) {
    errors.push(`${cLabel}: missing source references.`);
  } else {
    for (const src of cat.sources) {
      if (typeof src !== 'string' || !isValidHttpUrl(src)) {
        errors.push(`${cLabel}: invalid source URL "${String(src)}".`);
      }
    }
  }

  const seenAnswerIds = new Set<string>();
  const keyOwner = new Map<string, { answerId: string; raw: string }>();
  let hasFamiliar = false;
  let hasStarTier = false;

  for (const ans of cat.answers) {
    const aLabel = `${cLabel} / Answer "${ans.id}"`;

    if (!ID_RE.test(ans.id)) {
      errors.push(`${aLabel}: id must match /^[a-z0-9-]+$/.`);
    }
    if (seenAnswerIds.has(ans.id)) {
      errors.push(`${aLabel}: duplicate answer id within category.`);
    }
    seenAnswerIds.add(ans.id);

    if (!VALID_TIERS.includes(ans.tier as Tier)) {
      errors.push(`${aLabel}: invalid tier "${String(ans.tier)}".`);
    } else {
      if (ans.tier === 'familiar') hasFamiliar = true;
      if (ans.tier === 'deep-cut' || ans.tier === 'legendary') hasStarTier = true;
    }

    if (!ans.reveal || !ans.reveal.trim()) {
      errors.push(`${aLabel}: empty reveal sentence.`);
    }

    const forms = [ans.name, ...ans.aliases];
    const seenInThisAnswer = new Set<string>();
    for (const raw of forms) {
      const k = normalizeKey(raw);
      if (!k) {
        errors.push(`${aLabel}: empty normalized key from "${raw}".`);
        continue;
      }
      if (seenInThisAnswer.has(k)) continue;
      seenInThisAnswer.add(k);

      const existing = keyOwner.get(k);
      if (existing && existing.answerId !== ans.id) {
        errors.push(
          `${cLabel}: normalized key "${k}" collides between "${existing.answerId}" ("${existing.raw}") and "${ans.id}" ("${raw}").`
        );
      } else {
        keyOwner.set(k, { answerId: ans.id, raw });
      }
    }
  }

  if (!seenAnswerIds.has(cat.missRevealId)) {
    errors.push(`${cLabel}: missRevealId "${cat.missRevealId}" not found in category answers.`);
  }

  for (const rule of cat.outOfScope ?? []) {
    for (const term of rule.match) {
      const k = normalizeKey(term);
      if (!k) {
        errors.push(`${cLabel}: empty normalized key in outOfScope "${term}".`);
        continue;
      }
      const owner = keyOwner.get(k);
      if (owner) {
        errors.push(
          `${cLabel}: outOfScope term "${term}" (key "${k}") collides with answer "${owner.answerId}".`
        );
      }
    }
  }

  if (!hasFamiliar) {
    warnings.push(`${cLabel}: has no Familiar tier answer.`);
  }
  if (!hasStarTier) {
    warnings.push(`${cLabel}: has no Deep Cut or Legendary tier answer.`);
  }

  return { errors, warnings };
}

export function validateCategoryBank(categories: Category[]): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<string>();

  for (const cat of categories) {
    if (seenIds.has(cat.id)) {
      errors.push(`Category bank: duplicate category id "${cat.id}".`);
    }
    seenIds.add(cat.id);
    const rep = validateCategory(cat, 'Bank / ');
    errors.push(...rep.errors);
    warnings.push(...rep.warnings);
  }
  return { errors, warnings };
}

export function validateEditions(editions: Edition[]): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (editions.length === 0) {
    errors.push('EDITIONS list is empty.');
    return { errors, warnings };
  }

  const seenEditionIds = new Set<string>();
  let evergreenCount = 0;

  for (const edition of editions) {
    const eLabel = `Edition "${edition.id}"`;

    if (!ID_RE.test(edition.id)) {
      errors.push(`${eLabel}: id must match /^[a-z0-9-]+$/.`);
    }
    if (seenEditionIds.has(edition.id)) {
      errors.push(`${eLabel}: duplicate edition id.`);
    }
    seenEditionIds.add(edition.id);

    if (edition.activeFrom === null) {
      evergreenCount++;
    } else if (!isValidIsoDate(edition.activeFrom)) {
      errors.push(
        `${eLabel}: malformed activeFrom "${edition.activeFrom}" (expected YYYY-MM-DD or null).`
      );
    }

    if (edition.categories.length !== 5) {
      errors.push(`${eLabel}: expected exactly 5 categories, found ${edition.categories.length}.`);
    }

    const seenCategoryIds = new Set<string>();

    for (const cat of edition.categories) {
      if (seenCategoryIds.has(cat.id)) {
        errors.push(`${eLabel} / Category "${cat.id}": duplicate category id within edition.`);
      }
      seenCategoryIds.add(cat.id);
      const rep = validateCategory(cat, `${eLabel} / `);
      errors.push(...rep.errors);
      warnings.push(...rep.warnings);
    }
  }

  if (evergreenCount > 1) {
    errors.push(`Expected at most 1 edition with activeFrom === null, found ${evergreenCount}.`);
  }

  return { errors, warnings };
}
