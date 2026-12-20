/**
 * Canonical music genre normalization and official metadata lookup.
 * Filters out non-genre noise (artist names, video tags, recommendation labels)
 * so CasterHub /analytics only reports genuine broadcast music formats.
 */

const GENRE_RULES: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: "Dangdut", patterns: [/\bdangdut\b/i, /\bkoplo\b/i, /\bcampursari\b/i] },
  { canonical: "K-Pop", patterns: [/\bk[\s-]?pop\b/i, /\bkorean\b/i] },
  { canonical: "J-Pop", patterns: [/\bj[\s-]?pop\b/i, /\bjapanese\b/i, /\banime\b/i] },
  { canonical: "Pop Indonesia", patterns: [/\bindo[\s-]?pop\b/i, /\bpop indonesia\b/i, /\bindonesian\b/i] },
  { canonical: "Hip-Hop / Rap", patterns: [/\bhip[\s-]?hop\b/i, /\brap\b/i, /\btrap\b/i] },
  { canonical: "R&B / Soul", patterns: [/\br\s*&\s*b\b/i, /\brnb\b/i, /\bsoul\b/i, /\bneo[\s-]?soul\b/i] },
  { canonical: "Electronic / Dance", patterns: [/\belectronic\b/i, /\bedm\b/i, /\bdance\b/i, /\bhouse\b/i, /\btechno\b/i, /\btrance\b/i, /\belectro\b/i, /\bsynth/i, /\bambient\b/i, /\blo[\s-]?fi\b/i] },
  { canonical: "Alternative / Indie", patterns: [/\balternative\b/i, /\bindie\b/i, /\bshoegaze\b/i, /\bdream[\s-]?pop\b/i, /\bgrunge\b/i, /\bpost[\s-]?punk\b/i, /\bemo\b/i] },
  { canonical: "Rock", patterns: [/\brock\b/i, /\bpunk\b/i, /\bhard rock\b/i, /\bclassic rock\b/i, /\bpsychedelic\b/i] },
  { canonical: "Metal", patterns: [/\bmetal\b/i, /\bheavy metal\b/i, /\bmetalcore\b/i] },
  { canonical: "Jazz", patterns: [/\bjazz\b/i, /\bbossa\b/i, /\bswing\b/i] },
  { canonical: "Blues", patterns: [/\bblues\b/i] },
  { canonical: "Folk / Acoustic", patterns: [/\bfolk\b/i, /\bacoustic\b/i, /\bsinger[\s-]?songwriter\b/i] },
  { canonical: "Country", patterns: [/\bcountry\b/i, /\bamericana\b/i] },
  { canonical: "Reggae / Ska", patterns: [/\breggae\b/i, /\bska\b/i, /\bdub\b/i] },
  { canonical: "Funk / Disco", patterns: [/\bfunk\b/i, /\bdisco\b/i] },
  { canonical: "Classical / Instrumental", patterns: [/\bclassical\b/i, /\borchestra\b/i, /\binstrumental\b/i, /\bpiano\b/i] },
  { canonical: "Soundtrack", patterns: [/\bsoundtrack\b/i, /\bost\b/i, /\bscore\b/i, /\bfilm\b/i] },
  { canonical: "Latin", patterns: [/\blatin\b/i, /\breggaeton\b/i, /\bsalsa\b/i] },
  { canonical: "Gospel / Religi", patterns: [/\bgospel\b/i, /\bchristian\b/i, /\breligi\b/i, /\bislamic\b/i, /\bnasyid\b/i] },
  { canonical: "Pop", patterns: [/\bpop\b/i] },
];

const BLACKLIST_PATTERNS: RegExp[] = [
  /recommendation/i,
  /top track/i,
  /listener request/i,
  /background music/i,
  /presentation/i,
  /unknown/i,
  /music\s*video/i,
  /official/i,
];

/**
 * Normalizes a raw genre string against an allowlist of real music genres.
 * Returns `null` when the input is empty, blacklisted, or not a recognized genre.
 */
export function normalizeGenre(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 48) return null;

  for (const blocked of BLACKLIST_PATTERNS) {
    if (blocked.test(trimmed)) return null;
  }

  for (const rule of GENRE_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(trimmed)) {
        return rule.canonical;
      }
    }
  }

  return null;
}

const memoryGenreCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 500;

interface ItunesSearchResponse {
  results?: Array<{
    primaryGenreName?: string;
    trackName?: string;
    artistName?: string;
  }>;
}

/**
 * Queries the free iTunes Search API to resolve a track's official music genre.
 * Safe and bounded with a short timeout so telemetry ingestion never stalls.
 */
export async function lookupOfficialGenre(
  title: string,
  artist: string
): Promise<string | null> {
  const cleanTitle = title.trim();
  const cleanArtist = artist.trim();
  if (!cleanTitle) return null;

  const cacheKey = `${cleanArtist.toLowerCase()}::${cleanTitle.toLowerCase()}`;
  const cached = memoryGenreCache.get(cacheKey);
  if (cached) return cached;

  const query = [cleanArtist, cleanTitle].filter(Boolean).join(" ");
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    query
  )}&media=music&entity=song&limit=1`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as ItunesSearchResponse;
    const rawGenre = json.results?.[0]?.primaryGenreName;
    const canonical = normalizeGenre(rawGenre);

    if (canonical) {
      if (memoryGenreCache.size >= MAX_CACHE_ENTRIES) {
        const firstKey = memoryGenreCache.keys().next().value;
        if (firstKey) memoryGenreCache.delete(firstKey);
      }
      memoryGenreCache.set(cacheKey, canonical);
    }

    return canonical;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
