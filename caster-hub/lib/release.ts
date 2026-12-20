export interface ReleaseAssetInfo {
  name: string;
  url: string;
  sizeBytes: number;
  sizeLabel: string;
}

export interface LatestReleaseInfo {
  version: string;
  tagName: string;
  publishedAt: string | null;
  releaseUrl: string;
  windowsSetup: ReleaseAssetInfo;
  linuxDeb: ReleaseAssetInfo;
  linuxTar: ReleaseAssetInfo;
}

const REPO = "Tayen15/RadioBOSS-Controller";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function fallbackRelease(): LatestReleaseInfo {
  const tag = "v1.0.0";
  const base = `https://github.com/${REPO}/releases/latest/download`;
  return {
    version: "1.0.0",
    tagName: tag,
    publishedAt: null,
    releaseUrl: `https://github.com/${REPO}/releases/latest`,
    windowsSetup: {
      name: "CastDeck-Setup-x64.exe",
      url: `${base}/CastDeck-Setup-x64.exe`,
      sizeBytes: 0,
      sizeLabel: "Windows 10/11 (x64)",
    },
    linuxDeb: {
      name: "CastDeck-Linux-x64.deb",
      url: `${base}/CastDeck-Linux-x64.deb`,
      sizeBytes: 0,
      sizeLabel: "Debian / Ubuntu (.deb)",
    },
    linuxTar: {
      name: "CastDeck-Linux-x64.tar.gz",
      url: `${base}/CastDeck-Linux-x64.tar.gz`,
      sizeBytes: 0,
      sizeLabel: "Linux Portable (.tar.gz)",
    },
  };
}

export interface ReleaseNoteItem {
  tag: "NEW" | "FIX" | "PERF" | "UPDATE";
  text: string;
}

export interface ReleaseEntry {
  version: string;
  tagName: string;
  publishedAt: string | null;
  releaseUrl: string;
  items: ReleaseNoteItem[];
}

function classifyReleaseLine(line: string): ReleaseNoteItem["tag"] {
  const lower = line.toLowerCase();
  if (lower.startsWith("fix") || lower.includes("perbaikan") || lower.includes("bug")) return "FIX";
  if (lower.startsWith("perf") || lower.includes("cepat") || lower.includes("ringan") || lower.includes("cache")) return "PERF";
  if (lower.startsWith("feat") || lower.includes("baru") || lower.includes("tambahkan") || lower.includes("new")) return "NEW";
  return "UPDATE";
}

function parseReleaseBody(body: string | undefined): ReleaseNoteItem[] {
  if (!body) return [];
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•]\s+/.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, "").replace(/\*\*/g, "").trim())
    .filter((l) => l.length > 4 && l.length < 180)
    .slice(0, 6);

  return lines.map((text) => ({
    tag: classifyReleaseLine(text),
    text,
  }));
}

function fallbackRecentReleases(): ReleaseEntry[] {
  return [
    {
      version: "1.2.0",
      tagName: "v1.2.0",
      publishedAt: "2026-12-20T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.2.0`,
      items: [
        { tag: "NEW", text: "Logo baru CastDeck & CasterHub di aplikasi desktop, web, dan mobile." },
        { tag: "NEW", text: "Panduan interaktif spotlight saat pertama kali membuka CastDeck & Mobile." },
        { tag: "NEW", text: "Menu klik kanan pada daftar lagu & indikator progres instalasi update di header." },
        { tag: "FIX", text: "Perbaikan akurasi urutan pencarian lagu, dukungan font multibahasa (CJK), dan sinkronisasi CasterHub." },
      ],
    },
    {
      version: "1.1.0",
      tagName: "v1.1.0",
      publishedAt: "2026-12-10T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.1.0`,
      items: [
        { tag: "NEW", text: "Mini Mode always-on-top (Ctrl+M) untuk kontrol cepat di atas RadioBOSS." },
        { tag: "NEW", text: "Mobile Companion WebApp via QR Code dan PIN 6 digit di jaringan Wi-Fi studio." },
        { tag: "PERF", text: "Pencarian cerdas multi-sumber dengan pemeringkatan berdasarkan kebiasaan studio." },
      ],
    },
    {
      version: "1.0.0",
      tagName: "v1.0.0",
      publishedAt: "2026-12-01T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.0.0`,
      items: [
        { tag: "NEW", text: "Rilis perdana CastDeck untuk Windows x64 dan Linux x64 dengan integrasi penuh RadioBOSS." },
        { tag: "NEW", text: "Pratinjau headphone, naskah Cue & lirik, serta cache MP3 lokal otomatis." },
      ],
    },
  ];
}

export async function getRecentReleases(limit = 3): Promise<ReleaseEntry[]> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=${limit}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "CastDeck-WebPortal",
      },
      next: { revalidate: 600 },
    });

    if (!res.ok) return fallbackRecentReleases();
    const list = (await res.json()) as Array<{
      tag_name?: string;
      published_at?: string;
      html_url?: string;
      body?: string;
      draft?: boolean;
      prerelease?: boolean;
    }>;

    const valid = list
      .filter((r) => !r.draft && !r.prerelease)
      .slice(0, limit)
      .map((r) => {
        const tagName = r.tag_name || "v1.0.0";
        const version = tagName.replace(/^v/i, "");
        const parsed = parseReleaseBody(r.body);
        const fbMatch = fallbackRecentReleases().find((f) => f.version === version);
        return {
          version,
          tagName,
          publishedAt: r.published_at || null,
          releaseUrl: r.html_url || `https://github.com/${REPO}/releases/latest`,
          items:
            parsed.length > 0
              ? parsed
              : fbMatch?.items || [
                  { tag: "UPDATE", text: "Pembaruan stabilitas dan peningkatan performa siaran." },
                ],
        };
      });

    return valid.length > 0 ? valid : fallbackRecentReleases();
  } catch {
    return fallbackRecentReleases();
  }
}

export async function getLatestRelease(): Promise<LatestReleaseInfo> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "CastDeck-WebPortal",
      },
      next: { revalidate: 600 },
    });

    if (!res.ok) return fallbackRelease();
    const data = (await res.json()) as {
      tag_name?: string;
      published_at?: string;
      html_url?: string;
      assets?: Array<{
        name: string;
        browser_download_url: string;
        size: number;
      }>;
    };

    const tagName = data.tag_name || "v1.0.0";
    const version = tagName.replace(/^v/i, "");
    const assets = data.assets || [];
    const fb = fallbackRelease();

    const findAsset = (
      predicate: (name: string) => boolean,
      fallback: ReleaseAssetInfo
    ): ReleaseAssetInfo => {
      const match = assets.find((a) => predicate(a.name.toLowerCase()));
      if (!match) return fallback;
      return {
        name: match.name,
        url: match.browser_download_url,
        sizeBytes: match.size,
        sizeLabel: formatBytes(match.size) || fallback.sizeLabel,
      };
    };

    return {
      version,
      tagName,
      publishedAt: data.published_at || null,
      releaseUrl: data.html_url || fb.releaseUrl,
      windowsSetup: findAsset(
        (n) => n.endsWith(".exe") && n.includes("setup"),
        fb.windowsSetup
      ),
      linuxDeb: findAsset((n) => n.endsWith(".deb"), fb.linuxDeb),
      linuxTar: findAsset((n) => n.endsWith(".tar.gz"), fb.linuxTar),
    };
  } catch {
    return fallbackRelease();
  }
}
