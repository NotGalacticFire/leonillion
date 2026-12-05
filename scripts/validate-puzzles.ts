import {
  ALL_CATEGORIES,
  buildDailyEdition,
  buildViDailyEdition,
  CUSTOM_EDITIONS,
  LAUNCH_CATEGORY_IDS,
  LAUNCH_DATE,
  LEGACY_EDITIONS,
  SCHEDULE_V3_FROM,
  SCHEDULE_V3_SHIPPED,
  dailyCanonical,
} from '../src/data/editions/index.ts';
import { INFINITE_ONLY_CATEGORIES } from '../src/data/categories/infinite.ts';
import { validateCategoryBank, validateEditions } from '../src/game/validate.ts';
import type { Edition } from '../src/types.ts';

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

const bankReport = validateCategoryBank([...ALL_CATEGORIES, ...INFINITE_ONLY_CATEGORIES]);

const daily30: Edition[] = [];
const viDaily30: Edition[] = [];
for (let i = 0; i < 30; i++) {
  const d = addDays(LAUNCH_DATE, i);
  daily30.push(buildDailyEdition(d));
  viDaily30.push(buildViDailyEdition(d));
}

const editionsReport = validateEditions([
  ...daily30,
  ...viDaily30,
  ...CUSTOM_EDITIONS,
  ...LEGACY_EDITIONS,
]);

const scheduleErrors: string[] = [];

// New categories must start on a date, so days that were already played never change.
const launchIds = new Set(LAUNCH_CATEGORY_IDS);
for (const cat of ALL_CATEGORIES) {
  if (launchIds.has(cat.id)) {
    if (cat.addedOn) {
      scheduleErrors.push(`Category "${cat.id}" existed at launch and must not have addedOn.`);
    }
  } else if (!cat.addedOn || !/^\d{4}-\d{2}-\d{2}$/.test(cat.addedOn) || cat.addedOn <= LAUNCH_DATE) {
    scheduleErrors.push(
      `New category "${cat.id}" needs addedOn: 'YYYY-MM-DD' set to a FUTURE date (e.g. tomorrow), ` +
        `so already-published daily dispatches stay the same.`
    );
  }
}
for (const id of launchIds) {
  if (!ALL_CATEGORIES.some((c) => c.id === id)) {
    scheduleErrors.push(`Launch category "${id}" was removed. Never delete categories; old dispatches use it.`);
  }
}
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

  const viEd = viDaily30[i];
  if (!viEd.categories.every((c) => c.era === 'gta6')) {
    scheduleErrors.push(`GTA VI Daily "${viEd.id}" contains a non-gta6 category.`);
  }
  if (i > 0 && viEd.categories[0].id === viDaily30[i - 1].categories[0].id) {
    scheduleErrors.push(`GTA VI Daily "${viEd.id}" repeats opener from previous day.`);
  }
}

// No-repeat schedule (v3): published days must not change, and no repeat may be undisclosed.
const todayUtc = new Date().toISOString().slice(0, 10);
if (!SCHEDULE_V3_SHIPPED && SCHEDULE_V3_FROM < addDays(todayUtc, 2)) {
  scheduleErrors.push(
    `SCHEDULE_V3_FROM (${SCHEDULE_V3_FROM}) is less than two days away (today is ${todayUtc} UTC). Days production ` +
      `has already served must never change: move it to ${addDays(todayUtc, 2)} or later before deploying. ` +
      `After the first deploy that includes it, set SCHEDULE_V3_SHIPPED = true.`
  );
}
{
  const lastRun = new Map<string, string>();
  for (let i = 0; i < 400; i++) {
    const d = addDays(LAUNCH_DATE, i);
    for (const ed of [buildDailyEdition(d), buildViDailyEdition(d)]) {
      for (const cat of ed.categories) {
        const key = dailyCanonical(cat.id);
        const prev = lastRun.get(key);
        if (d >= SCHEDULE_V3_FROM && prev && prev < d && !ed.replays?.includes(cat.id)) {
          scheduleErrors.push(`"${ed.id}" repeats "${cat.id}" (last run ${prev}) without disclosing it in replays.`);
        }
      }
    }
    for (const ed of [buildDailyEdition(d), buildViDailyEdition(d)]) {
      for (const cat of ed.categories) lastRun.set(dailyCanonical(cat.id), d);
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
const infAnswers = INFINITE_ONLY_CATEGORIES.reduce((n, c) => n + c.answers.length, 0);
console.log(
  `Puzzle validation passed: ${ALL_CATEGORIES.length} daily categories (${totalAnswers} answers) + ${INFINITE_ONLY_CATEGORIES.length} Infinite-only (${infAnswers} answers), 30 All-GTA + 30 GTA-VI daily editions verified, ${allWarnings.length} warning(s).`
);
