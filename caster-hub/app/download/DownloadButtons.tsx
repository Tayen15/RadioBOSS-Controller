"use client";

import { useEffect, useState } from "react";
import type { LatestReleaseInfo } from "@/lib/release";

interface DownloadButtonsProps {
  release: LatestReleaseInfo;
}

export function DownloadButtons({ release }: DownloadButtonsProps) {
  const [os, setOs] = useState<"windows" | "linux">("windows");

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes("linux") && !ua.includes("android")) {
      setOs("linux");
    }
  }, []);

  const primaryAsset = os === "linux" ? release.linuxDeb : release.windowsSetup;
  const primaryLabel =
    os === "linux"
      ? `Unduh untuk Linux (.deb)`
      : `Unduh untuk Windows`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <a
          href={primaryAsset.url}
          className="inline-flex items-center justify-center gap-2.5 bg-amberSignal hover:bg-amberHover text-carbon font-bold text-sm sm:text-base px-6 py-3.5 rounded-xl transition-colors shadow-lg shadow-amberSignal/15"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" x2="12" y1="15" y2="3" />
          </svg>
          <span>{primaryLabel}</span>
          <span className="font-mono text-xs bg-carbon/15 px-2 py-0.5 rounded-md">
            v{release.version}
          </span>
        </a>

        <a
          href="#demo"
          className="inline-flex items-center justify-center gap-2 bg-slateDeck hover:bg-control text-zinc-200 border border-borderLine font-semibold text-sm sm:text-base px-5 py-3.5 rounded-xl transition-colors"
        >
          <span>Coba Demo Interaktif</span>
        </a>
      </div>

      {/* Platform Switcher / Direct Alternative Installers */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-400">
        <a
          href={release.windowsSetup.url}
          className="hover:text-amberSignal transition-colors inline-flex items-center gap-1.5"
        >
          <span className="text-zinc-500">Windows x64:</span>
          <span className="font-mono text-zinc-300 underline decoration-zinc-700 underline-offset-4">
            Setup (.exe)
          </span>
          {release.windowsSetup.sizeBytes > 0 && (
            <span className="font-mono text-zinc-500">· {release.windowsSetup.sizeLabel}</span>
          )}
        </a>

        <span className="text-zinc-700 hidden sm:inline">|</span>

        <a
          href={release.linuxDeb.url}
          className="hover:text-amberSignal transition-colors inline-flex items-center gap-1.5"
        >
          <span className="text-zinc-500">Ubuntu / Debian:</span>
          <span className="font-mono text-zinc-300 underline decoration-zinc-700 underline-offset-4">
            Paket .deb
          </span>
          {release.linuxDeb.sizeBytes > 0 && (
            <span className="font-mono text-zinc-500">· {release.linuxDeb.sizeLabel}</span>
          )}
        </a>

        <span className="text-zinc-700 hidden sm:inline">|</span>

        <a
          href={release.linuxTar.url}
          className="hover:text-amberSignal transition-colors inline-flex items-center gap-1.5"
        >
          <span className="text-zinc-500">Linux Universal:</span>
          <span className="font-mono text-zinc-300 underline decoration-zinc-700 underline-offset-4">
            Archive .tar.gz
          </span>
          {release.linuxTar.sizeBytes > 0 && (
            <span className="font-mono text-zinc-500">· {release.linuxTar.sizeLabel}</span>
          )}
        </a>
      </div>
    </div>
  );
}
