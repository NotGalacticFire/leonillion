/**
 * Normalize a player's guess or answer alias to a canonical lookup key.
 * 1. NFKD decompose and strip combining marks (accents).
 * 2. Lowercase.
 * 3. Replace '&' with ' and '.
 * 4. Remove straight and curly apostrophes.
 * 5. Replace non-alphanumeric runs with spaces; collapse and trim.
 * 6. Drop a leading 'the '.
 * 7. Remove all remaining spaces.
 */
export function normalizeKey(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the\s+/, '')
    .replace(/\s+/g, '');
}

/** Like normalizeKey, but returns the individual words (for word-level matching). */
export function normalizeWords(input: string): string[] {
  return input
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the\s+/, '')
    .split(/\s+/)
    .filter(Boolean);
}
