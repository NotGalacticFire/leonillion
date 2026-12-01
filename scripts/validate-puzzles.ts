import {
  ALL_CATEGORIES,
  buildDailyEdition,
  CUSTOM_EDITIONS,
  LAUNCH_DATE,
  LEGACY_EDITIONS,
} from '../src/data/editions/index.ts';
import { validateCategoryBank, validateEditions } from '../src/game/validate.ts';
import type { Edition } from '../src/types.ts';

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

const bankReport = validateCategoryBank(ALL_CATEGORIES);

const daily30: Edition[] = [];
for (let i = 0; i < 30; i++) {
  daily30.push(buildDailyEdition(addDays(LAUNCH_DATE, i)));
}

const editionsReport = validateEditions([...daily30, ...CUSTOM_EDITIONS, ...LEGACY_EDITIONS]);

const scheduleErrors: string[] = [];
for (let i = 0; i < daily30.length; i++) {
  const ed = daily30[i];
  const viCount = ed.categories.filter((c) => c.era === 'gta6').length;
  const seriesCount = ed.categories.filter((c) => c.era === 'series').length;
  if (viCount !== 1 || seriesCount !== 4) {
    scheduleErrors.push(
      `Daily "${ed.id}": expected 1 gta6 + 4 series categories, got ${viCount} gta6 + ${seriesCount} series.`
    );
  }
  if (i > 0) {
    const prevIds = new Set(daily30[i - 1].categories.map((c) => c.id));
    for (const cat of ed.categories) {
      if (prevIds.has(cat.id)) {
        scheduleErrors.push(
          `Daily "${ed.id}" repeats category "${cat.id}" from consecutive day "${daily30[i - 1].id}".`
        );
      }
    }
  }
}

const allWarnings = [...bankReport.warnings, ...editionsReport.warnings];
const allErrors = [...bankReport.errors, ...editionsReport.errors, ...scheduleErrors];

for (const w of allWarnings) {
  console.warn(`WARN: ${w}`);
}

if (allErrors.length > 0) {
  for (const e of allErrors) {
    console.error(`ERROR: ${e}`);
  }
  console.error(`\nPuzzle validation failed with ${allErrors.length} error(s).`);
  process.exit(1);
}

const totalAnswers = ALL_CATEGORIES.reduce((n, c) => n + c.answers.length, 0);
console.log(
  `Puzzle validation passed: ${ALL_CATEGORIES.length} categories (${totalAnswers} answers), 30 consecutive daily editions verified, ${allWarnings.length} warning(s).`
);
