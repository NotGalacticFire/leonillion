import type { Edition } from '../../types.ts';
import { FIRST_DISPATCH_V1 } from './first-dispatch-v1.ts';

export const EDITIONS: Edition[] = [FIRST_DISPATCH_V1];

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getEdition(id: string, editions: Edition[] = EDITIONS): Edition | undefined {
  return editions.find((e) => e.id === id);
}

/**
 * Resolve the active edition for a given local date:
 * - Candidates are editions with activeFrom === null or activeFrom <= today (YYYY-MM-DD local).
 * - Returns the candidate with the latest activeFrom, treating null as the earliest.
 * - First Dispatch (activeFrom: null) remains active immediately and on every subsequent day
 *   until a dated edition is added with activeFrom <= today.
 */
export function getActiveEdition(now: Date = new Date(), editions: Edition[] = EDITIONS): Edition {
  const today = formatLocalDate(now);
  const candidates = editions.filter((e) => e.activeFrom === null || e.activeFrom <= today);

  if (candidates.length === 0) {
    return editions[0];
  }

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    const curr = candidates[i];
    if (best.activeFrom === null && curr.activeFrom !== null) {
      best = curr;
    } else if (
      best.activeFrom !== null &&
      curr.activeFrom !== null &&
      curr.activeFrom > best.activeFrom
    ) {
      best = curr;
    }
  }
  return best;
}
