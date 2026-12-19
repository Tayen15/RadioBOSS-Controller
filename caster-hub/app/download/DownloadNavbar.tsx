import Link from "next/link";

interface DownloadNavbarProps {
  version: string;
}

export function DownloadNavbar({ version }: DownloadNavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-borderLine/80 bg-carbon/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/download" className="flex items-center gap-2.5 group">
          <span className="h-8 w-8 rounded-lg bg-amberSignal/15 border border-amberSignal/40 flex items-center justify-center text-amberSignal group-hover:bg-amberSignal group-hover:text-carbon transition-colors">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
              <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
              <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
            </svg>
          </span>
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
