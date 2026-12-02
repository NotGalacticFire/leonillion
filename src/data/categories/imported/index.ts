import type { Category } from '../../../types.ts';

/**
 * Categories added with `npm run import-categories -- <file.json>`.
 * The importer writes each batch as a JSON file next to this one and adds it below.
 * Each category carries `addedOn`, so it joins the daily rotation from that date
 * (Infinite Mode can use it straight away).
 */
import batch_2026_12_03_mx5ntfqy from './batch-2026-12-03-mx5ntfqy.json' with { type: 'json' };
import batch_2026_12_03_mx5qxsrw from './batch-2026-12-03-mx5qxsrw.json' with { type: 'json' };
// IMPORTED-BATCHES-START
export const IMPORTED_CATEGORIES: Category[] = [
  ...(batch_2026_12_03_mx5ntfqy as Category[]),
  ...(batch_2026_12_03_mx5qxsrw as Category[]),
];
// IMPORTED-BATCHES-END
