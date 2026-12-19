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
