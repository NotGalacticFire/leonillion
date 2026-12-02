/**
 * Fetch the reference pages a new category cites (GTA wiki / Wikipedia) as plain text,
 * so the fact-checker can verify answers against real sources for free.
 */

const UA = 'LeonillionBot/1.0 (+https://leonillion.com; trivia fact-checking)';
const MAX_CHARS_PER_SOURCE = 30_000;

function apiUrlFor(sourceUrl: string): { url: string; kind: 'fandom' | 'wikipedia' } | null {
  let u: URL;
  try {
    u = new URL(sourceUrl);
  } catch {
    return null;
  }
  const wikiPath = u.pathname.match(/^\/wiki\/(.+)$/);
  const pageParam = u.searchParams.get('page');
  const title = wikiPath ? decodeURIComponent(wikiPath[1]) : pageParam;
  if (!title) return null;

  if (u.hostname === 'gta.fandom.com') {
    const q = new URLSearchParams({ action: 'parse', page: title, prop: 'text', format: 'json', formatversion: '2', redirects: '1' });
    return { url: `https://gta.fandom.com/api.php?${q}`, kind: 'fandom' };
  }
  if (u.hostname === 'en.wikipedia.org') {
    const q = new URLSearchParams({
      action: 'query', prop: 'extracts', explaintext: '1', titles: title, format: 'json', formatversion: '2', redirects: '1',
    });
    return { url: `https://en.wikipedia.org/w/api.php?${q}`, kind: 'wikipedia' };
  }
  return null;
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|li|tr|h[1-6]|div|dd|dt)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\[\d+\]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/** Plain text of up to `max` cited pages. Unsupported or failing sources are skipped. */
export async function fetchSourceTexts(urls: string[], max = 2): Promise<{ url: string; text: string }[]> {
  const out: { url: string; text: string }[] = [];
  for (const sourceUrl of urls) {
    if (out.length >= max) break;
    const api = apiUrlFor(sourceUrl);
    if (!api) continue;
    try {
      const res = await fetch(api.url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15_000) });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        parse?: { text?: string };
        query?: { pages?: { extract?: string; missing?: boolean }[] };
      };
      const text =
        api.kind === 'fandom'
          ? htmlToText(data.parse?.text ?? '')
          : (data.query?.pages?.[0]?.extract ?? '').trim();
      if (text.length > 200) out.push({ url: sourceUrl, text: text.slice(0, MAX_CHARS_PER_SOURCE) });
    } catch {
      // unreachable source: skip it
    }
  }
  return out;
}

export const GAME_PAGE_SUFFIXES: Record<'gta6' | 'series', string[]> = {
  gta6: ['GTA VI', 'Grand Theft Auto VI'],
  series: [
    'GTA V', 'GTA Online', 'GTA IV', 'GTA San Andreas', 'GTA Vice City', 'GTA III',
    'GTA Liberty City Stories', 'GTA Vice City Stories', 'GTA Chinatown Wars',
  ],
};

const SKIP_TITLE =
  /^(Credits|Cheats|Achievements|Secrets|Glitches|Beta|Trivia|Controls|Loading Screens|Artwork|Unused|Plot|100%|Updates|Dialogues|Statistics|Multiplayer|Wanted Level|Character Switching|Clothing|Mission Replay|Saving|Easter)/i;

/** GTA wiki "<Things> in <Game>" list pages, e.g. "Gangs in GTA VI". Never throws. */
export async function findListPages(suffix: string): Promise<string[]> {
  const q = new URLSearchParams({
    action: 'query', list: 'search', srsearch: `"in ${suffix}"`, srnamespace: '0',
    srlimit: '100', format: 'json', formatversion: '2',
  });
  try {
    const res = await fetch(`https://gta.fandom.com/api.php?${q}`, {
      headers: { 'user-agent': UA },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { query?: { search?: { title: string }[] } };
    const exact = new RegExp(` in ${suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
    return (data.query?.search ?? [])
      .map((r) => r.title)
      .filter((t) => exact.test(t) && !t.includes('/') && !SKIP_TITLE.test(t));
  } catch {
    return [];
  }
}

export function wikiUrl(title: string): string {
  return `https://gta.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

/**
 * Evidence for the referee: GTA wiki search results for a guess, with the intro of the top
 * pages. Lets the referee judge content newer than the model (e.g. GTA VI). Never throws.
 */
export async function wikiEvidence(guess: string, gameHint: string, maxPages = 2): Promise<string> {
  const search = async (query: string): Promise<string[]> => {
    const q = new URLSearchParams({
      action: 'query', list: 'search', srsearch: query, srnamespace: '0', srlimit: '5', format: 'json', formatversion: '2',
    });
    try {
      const res = await fetch(`https://gta.fandom.com/api.php?${q}`, {
        headers: { 'user-agent': UA },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { query?: { search?: { title: string }[] } };
      return (data.query?.search ?? []).map((r) => r.title);
    } catch {
      return [];
    }
  };
  const intro = async (title: string): Promise<string> => {
    const q = new URLSearchParams({
      action: 'parse', page: title, prop: 'text', section: '0', format: 'json', formatversion: '2', redirects: '1',
    });
    try {
      const res = await fetch(`https://gta.fandom.com/api.php?${q}`, {
        headers: { 'user-agent': UA },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return '';
      const data = (await res.json()) as { parse?: { text?: string } };
      return htmlToText(data.parse?.text ?? '').slice(0, 1200);
    } catch {
      return '';
    }
  };

  const [withHint, plain] = await Promise.all([search(`${guess} ${gameHint}`), search(guess)]);
  const titles = [...new Set([...withHint, ...plain])].filter((t) => !t.includes('/')).slice(0, maxPages);
  const texts = await Promise.all(titles.map(intro));
  return titles
    .map((t, i) => (texts[i] ? `[${t}] ${texts[i]}` : ''))
    .filter(Boolean)
    .join('\n\n');
}
