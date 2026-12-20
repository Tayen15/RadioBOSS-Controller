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
  title?: string;
  text: string;
}

export interface ReleaseEntry {
  version: string;
  tagName: string;
  publishedAt: string | null;
  releaseUrl: string;
  items: ReleaseNoteItem[];
}

function cleanInlineMarkdown(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();
}

function classifyReleaseLine(
  sectionHeading: string,
  line: string
): ReleaseNoteItem["tag"] {
  const sec = sectionHeading.toLowerCase();
  const lower = line.toLowerCase();

  if (
    sec.includes("fix") ||
    lower.startsWith("fix") ||
    lower.startsWith("perbaikan")
  ) {
    return "FIX";
  }
  if (
    sec.includes("perf") ||
    lower.startsWith("perf") ||
    lower.includes("kecepatan") ||
    lower.includes("lebih ringan") ||
    lower.includes("lebih cepat")
  ) {
    return "PERF";
  }
  if (
    sec.includes("fitur baru") ||
    sec.includes("what's new") ||
    sec.includes("new feature") ||
    lower.startsWith("feat")
  ) {
    return "NEW";
  }
  return "UPDATE";
}

function parseReleaseBody(body: string | undefined): ReleaseNoteItem[] {
  if (!body) return [];
  const items: ReleaseNoteItem[] = [];
  let currentHeading = "";

  for (const rawLine of body.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Track section headings (e.g. "### Fitur Baru", "### Perbaikan & Peningkatan")
    const headingMatch = trimmed.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      currentHeading = headingMatch[1].trim();
      continue;
    }

    // Parse bullet items without truncating long descriptions
    if (!/^[-*•]\s+/.test(trimmed)) continue;
    const withoutBullet = trimmed.replace(/^[-*•]\s+/, "").trim();
    if (withoutBullet.length < 6) continue;

    // Extract optional bold title pattern: "**Judul**: deskripsi" or "**Judul:** deskripsi"
    const boldTitleMatch = withoutBullet.match(/^\*\*([^*]+?)(?::)?\*\*:?\s*(.+)$/);
    let title: string | undefined;
    let desc: string;

    if (boldTitleMatch) {
      title = cleanInlineMarkdown(boldTitleMatch[1].replace(/:$/, ""));
      desc = cleanInlineMarkdown(boldTitleMatch[2]);
    } else {
      desc = cleanInlineMarkdown(withoutBullet);
    }

    items.push({
      tag: classifyReleaseLine(currentHeading, `${title || ""} ${desc}`),
      title,
      text: desc,
    });
  }

  return items.slice(0, 20);
}

function fallbackRecentReleases(): ReleaseEntry[] {
  return [
    {
      version: "1.2.0",
      tagName: "v1.2.0",
      publishedAt: "2026-12-20T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.2.0`,
      items: [
        {
          tag: "NEW",
          title: "Tutorial Interaktif Spotlight (Desktop & Mobile)",
          text: "Panduan awal interaktif yang menyorot langsung elemen antarmuka nyata serta input Nama DJ / Penyiar saat pertama kali dijalankan.",
        },
        {
          tag: "NEW",
          title: "Menu Klik Kanan Daftar Lagu",
          text: "Klik kanan baris lagu di Pencarian dan Rekomendasi untuk langsung Muat ke Deck, Putar Berikutnya, Tambah ke Antrean, Pratinjau Audio, atau Lihat Cue & Lirik.",
        },
        {
          tag: "NEW",
          title: "Banner Rekomendasi & Thumbnail Mobile",
          text: "Kartu unggulan Rekomendasi Pilihan ber-thumbnail di tab Up Next serta banner gambar On-Air di Mobile Companion WebApp.",
        },
        {
          tag: "NEW",
          title: "Redesign CasterHub & Halaman /charts",
          text: "Beranda baru dengan kartu khusus ON AIR · LIVE, grid 3 kolom CasterHub Top Hits, serta halaman penuh /charts.",
        },
        {
          tag: "FIX",
          title: "Dukungan Font Multi-Bahasa (CJK & Global)",
          text: "Judul lagu berbahasa Mandarin, Jepang, Korea, dan karakter non-Latin lainnya kini tampil utuh tanpa garis/kotak.",
        },
        {
          tag: "FIX",
          title: "Smart Search Fuzzy & Filter Noise",
          text: "Toleransi typo pada kata kunci pencarian, prioritas lebih kuat untuk master lagu resmi, dan penalti tegas untuk backing track, cover, serta remix.",
        },
        {
          tag: "FIX",
          title: "Perbaikan Audio Preview & Mobile UX",
          text: "Streaming langsung yt-dlp ke ffmpeg untuk mencegah error 403, dock mini preview mengambang di Mobile dengan tombol Stop langsung, serta Tab Cue otomatis.",
        },
      ],
    },
    {
      version: "1.1.0",
      tagName: "v1.1.0",
      publishedAt: "2026-12-10T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.1.0`,
      items: [
        {
          tag: "NEW",
          title: "Smart Search Multi-Sumber & Studio-Aware Ranking",
          text: "Menggabungkan perpustakaan disk lokal, katalog lagu resmi YouTube Music, dan hasil video secara paralel dengan pemeringkatan berdasarkan kebiasaan studio.",
        },
        {
          tag: "NEW",
          title: "Compact Always-on-Top Mini Mode (Ctrl+M)",
          text: "Mode ringkas 468×174 piksel yang mengambang di atas RadioBOSS untuk memantau lagu on-air dan kontrol transport cepat.",
        },
        {
          tag: "NEW",
          title: "Mobile Companion WebApp & QR Pairing",
          text: "Kendalikan CastDeck dari browser HP di jaringan Wi-Fi studio menggunakan QR Code, PIN 6 digit, WebSocket real-time, dan opsi Mode Produser.",
        },
        {
          tag: "NEW",
          title: "Portal Unduhan & Demo Interaktif (/download)",
          text: "Halaman khusus CastDeck di CasterHub dengan unduhan installer langsung untuk Windows dan Linux serta demo interaktif.",
        },
      ],
    },
    {
      version: "1.0.0",
      tagName: "v1.0.0",
      publishedAt: "2026-12-01T00:00:00Z",
      releaseUrl: `https://github.com/${REPO}/releases/tag/v1.0.0`,
      items: [
        {
          tag: "NEW",
          title: "Pure Native Desktop Engine",
          text: "Rilis perdana CastDeck sepenuhnya sebagai aplikasi desktop native tanpa ketergantungan browser/WebView.",
        },
        {
          tag: "NEW",
          title: "Pratinjau Audio Headphone Interaktif",
          text: "Pemutar pratinjau bawaan dengan seekable progress bar dan auto-stop otomatis saat pindah lagu atau kirim ke RadioBOSS.",
        },
        {
          tag: "NEW",
          title: "Auto-Update Background & Multi-Platform",
          text: "Pengecekan pembaruan otomatis di latar belakang serta paket Windows x64 (.exe) dan Linux x64 (.deb & .tar.gz).",
        },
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
