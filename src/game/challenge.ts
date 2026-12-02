import type { Edition } from '../types.ts';

const CODE_RE = /^[A-Za-z0-9_-]{8,300}$/;

function toBase64Url(ascii: string): string {
  const b64 = btoa(ascii);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string | null {
  try {
    let b64 = code.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4;
    if (pad === 1) return null;
    if (pad > 0) b64 += '='.repeat(4 - pad);
    return atob(b64);
  } catch {
    return null;
  }
}

export function encodeChallenge(editionId: string, answers: (string | null)[]): string {
  const payload = ['1', editionId, ...answers.map((a) => (a && a.length > 0 ? a : '_'))].join('|');
  return toBase64Url(payload);
}

export function buildChallengeUrl(
  editionId: string,
  answers: (string | null)[],
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
): string {
  const code = encodeChallenge(editionId, answers);
  return `${origin}${pathname}#c=${code}`;
}

export type DecodeResult =
  | { ok: true; code: string; editionId: string; answers: (string | null)[] }
  | { ok: false; reason: string };

/** The edition id inside a challenge code, without validating its answers. */
export function peekChallengeEditionId(code: string): string | null {
  if (!code || !CODE_RE.test(code)) return null;
  const payload = fromBase64Url(code);
  if (payload === null) return null;
  const parts = payload.split('|');
  return parts[0] === '1' && parts[1] ? parts[1] : null;
}

export function decodeChallenge(
  code: string,
  lookupEdition: (id: string) => Edition | undefined
): DecodeResult {
  if (!code || !CODE_RE.test(code)) {
    return { ok: false, reason: 'Malformed challenge code.' };
  }

  const payload = fromBase64Url(code);
  if (payload === null) {
    return { ok: false, reason: 'Could not decode challenge code.' };
  }

  const parts = payload.split('|');
  if (parts[0] !== '1') {
    return { ok: false, reason: 'Unsupported challenge version.' };
  }

  const editionId = parts[1];
  if (!editionId) {
    return { ok: false, reason: 'Missing edition ID.' };
  }

  const edition = lookupEdition(editionId);
  if (!edition) {
    return { ok: false, reason: `Unknown edition "${editionId}".` };
  }

  const rawAnswers = parts.slice(2);
  if (rawAnswers.length !== edition.categories.length) {
    return { ok: false, reason: 'Wrong number of round answers in challenge.' };
  }

  const answers: (string | null)[] = [];
  for (let i = 0; i < rawAnswers.length; i++) {
    const token = rawAnswers[i];
    if (token === '_') {
      answers.push(null);
      continue;
    }
    const category = edition.categories[i];
    const valid = category.answers.some((a) => a.id === token);
    if (!valid) {
      return { ok: false, reason: `Invalid answer "${token}" for round ${i + 1}.` };
    }
    answers.push(token);
  }

  return { ok: true, code, editionId, answers };
}

export function parseChallengeFromHash(hash: string): string | null {
  if (!hash) return null;
  const trimmed = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!trimmed) return null;
  for (const part of trimmed.split('&')) {
    if (part.startsWith('c=')) {
      return part.slice(2);
    }
  }
  return null;
}
