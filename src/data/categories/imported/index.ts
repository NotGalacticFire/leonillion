import type { Category } from '../../../types.ts';

/**
 * Categories added with `npm run import-categories -- <file.json>`.
 * The importer writes each batch as a JSON file next to this one and adds it below.
 * Each category carries `addedOn`, so it joins the daily rotation from that date
 * (Infinite Mode can use it straight away).
 */
// IMPORTED-BATCHES-START
export const IMPORTED_CATEGORIES: Category[] = [];
// IMPORTED-BATCHES-END
