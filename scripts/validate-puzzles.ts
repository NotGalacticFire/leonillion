import { EDITIONS } from '../src/data/editions/index.ts';
import { validateEditions } from '../src/game/validate.ts';

const report = validateEditions(EDITIONS);

for (const w of report.warnings) {
  console.warn(`WARN: ${w}`);
}

if (report.errors.length > 0) {
  for (const e of report.errors) {
    console.error(`ERROR: ${e}`);
  }
  console.error(`\nPuzzle validation failed with ${report.errors.length} error(s).`);
  process.exit(1);
}

console.log(
  `Puzzle validation passed: ${EDITIONS.length} edition(s), ${EDITIONS.reduce(
    (n, e) => n + e.categories.reduce((m, c) => m + c.answers.length, 0),
    0
  )} answers, ${report.warnings.length} warning(s).`
);
