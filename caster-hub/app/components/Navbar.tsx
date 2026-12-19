import Link from "next/link";

interface NavbarProps {
  activeStationsOnline?: number;
  currentPath?: "/" | "/charts" | "/stations" | "/analytics";
}

export function Navbar({ activeStationsOnline = 0, currentPath = "/" }: NavbarProps) {
  const navLinks = [
    { href: "/", label: "Beranda", id: "/" },
    { href: "/charts", label: "Top Chart", id: "/charts" },
    { href: "/stations", label: "Stasiun", id: "/stations" },
    { href: "/analytics", label: "Analitik", id: "/analytics" },
  ];

  return (
    <header className="border-b border-borderLine bg-slateDeck/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="h-7 w-7 rounded-lg bg-amberSignal/15 border border-amberSignal/35 flex items-center justify-center text-amberSignal group-hover:bg-amberSignal group-hover:text-carbon transition-colors">
              <svg
                width="14"
                height="14"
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
              </svg>
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white">
                CasterHub
              </span>
              <span className="hidden sm:inline text-[11px] text-zinc-500 font-medium">
                by CastDeck
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-xs">
            {navLinks.map((link) => {
              const isActive = currentPath === link.id;
              return (
                <Link
                  key={link.id}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg transition font-medium ${
                    isActive
                      ? "bg-amberSignal text-carbon font-bold"
                      : "text-zinc-400 hover:text-white hover:bg-surfaceControl"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-xs shrink-0">
          <div
            className={`hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg border font-mono transition ${
              activeStationsOnline > 0
                ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
                : "text-zinc-400 bg-carbon/80 border-borderLine"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                activeStationsOnline > 0 ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"
              }`}
            />
            <span>
              {activeStationsOnline > 0
                ? `${activeStationsOnline} Online`
                : "Standby"}
            </span>
          </div>

          <Link
            href="/download"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surfaceControl hover:bg-amberSignal hover:text-carbon text-zinc-200 border border-borderLine hover:border-amberSignal font-semibold transition-colors"
          >
            <svg
              width="13"
              height="13"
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
            <span>Unduh CastDeck</span>
          </Link>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <nav className="md:hidden border-t border-borderLine/70 px-4 py-2 flex items-center gap-1.5 overflow-x-auto text-xs">
        {navLinks.map((link) => {
          const isActive = currentPath === link.id;
          return (
            <Link
              key={link.id}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg transition font-medium shrink-0 ${
                isActive
                  ? "bg-amberSignal text-carbon font-bold"
                  : "text-zinc-400 hover:text-white bg-carbon/60 border border-borderLine"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
        <span className="ml-auto font-mono text-[11px] text-zinc-400 shrink-0 flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              activeStationsOnline > 0 ? "bg-emerald-400" : "bg-zinc-600"
            }`}
          />
          {activeStationsOnline} Online
        </span>
      </nav>
    </header>
  );
}
