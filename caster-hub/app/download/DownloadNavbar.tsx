import Link from "next/link";

interface DownloadNavbarProps {
  version: string;
}

export function DownloadNavbar({ version }: DownloadNavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-borderLine/80 bg-carbon/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/download" className="flex items-center gap-2.5 group">
          <svg
            width="30"
            height="30"
            viewBox="0 0 128 128"
            fill="none"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-200 group-hover:scale-105"
          >
            <rect x="4" y="4" width="120" height="120" rx="28" fill="#121218" stroke="#2A2A35" strokeWidth="3" />
            <path d="M84 39.5A34 34 0 1 0 84 88.5" stroke="#F4F4F6" strokeWidth="13" strokeLinecap="round" />
            <path d="M58 49.5C58 46.8 60.9 45.1 63.2 46.5L85.4 60.0C87.6 61.3 87.6 64.7 85.4 66.0L63.2 79.5C60.9 80.9 58 79.2 58 76.5V49.5Z" fill="#F59E0B" />
          </svg>
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-base tracking-tight text-white">CastDeck</span>
            <span className="font-mono text-[11px] text-zinc-500">v{version}</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400">
          <a href="#demo" className="hover:text-white transition-colors">
            Demo Interaktif
          </a>
          <a href="#fitur" className="hover:text-white transition-colors">
            Kemampuan
          </a>
          <a href="#panduan" className="hover:text-white transition-colors">
            Panduan Setup
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white px-3.5 py-2 rounded-lg border border-borderLine bg-slateDeck hover:bg-control transition-colors inline-flex items-center gap-1.5"
          >
            <span>Buka CasterHub</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
