import Link from "next/link";

const EXPLORE_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/charts", label: "Top Chart" },
  { href: "/stations", label: "Stasiun Aktif" },
  { href: "/analytics", label: "Analitik" },
];

const ECOSYSTEM_LINKS = [
  { href: "/download", label: "Unduh CastDeck", external: false },
  {
    href: "https://github.com/Tayen15/RadioBOSS-Controller/releases",
    label: "Rilis GitHub",
    external: true,
  },
  {
    href: "https://hi.oktaa.my.id",
    label: "oktaamyid",
    external: true,
  },
];

export function Footer() {
  return (
    <footer className="border-t border-borderLine bg-slateDeck/40">
      <div className="max-w-7xl mx-auto px-4 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          {/* Left Zone: Brand Mark, Summary & CTA */}
          <div className="md:col-span-6 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <svg
                width="26"
                height="26"
                viewBox="0 0 128 128"
                fill="none"
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-hover:scale-105"
              >
                <rect
                  x="4"
                  y="4"
                  width="120"
                  height="120"
                  rx="28"
                  fill="#121218"
                  stroke="#2A2A35"
                  strokeWidth="3"
                />
                <path
                  d="M65.2 41.0A26 26 0 1 0 65.2 87.0"
                  stroke="#F4F4F6"
                  strokeWidth="11.5"
                  strokeLinecap="round"
                />
                <path
                  d="M64.5 57.1A17 17 0 0 1 64.5 70.9"
                  stroke="#F59E0B"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d="M79.0 46.0A35 35 0 0 1 79.0 82.0"
                  stroke="#F59E0B"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d="M91.9 32.8A53 53 0 0 1 91.9 95.2"
                  stroke="#F59E0B"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-sm tracking-tight text-white">
                  CasterHub
                </span>
                <span className="text-[11px] text-zinc-500 font-medium">
                  by CastDeck
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md">
              Jaringan siaran langsung, tangga lagu radio, dan analitik studio untuk ekosistem CastDeck dan RadioBOSS.
            </p>

            <div className="pt-0.5">
              <Link
                href="/download"
                className="inline-flex items-center gap-1.5 bg-amberSignal hover:bg-amberHover text-carbon font-bold text-xs px-4 py-2 rounded-lg transition-colors"
              >
                <span>Unduh CastDeck</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Right Zone: Structured Navigation Columns */}
          <div className="md:col-span-6 grid grid-cols-2 gap-8 md:max-w-sm md:ml-auto w-full">
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Jelajah
              </h3>
              <ul className="space-y-2 text-xs">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-zinc-300 hover:text-amberSignal transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Ekosistem
              </h3>
              <ul className="space-y-2 text-xs">
                {ECOSYSTEM_LINKS.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-300 hover:text-amberSignal transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-zinc-300 hover:text-amberSignal transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Attribution Bar */}
        <div className="mt-10 pt-5 border-t border-borderLine/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} CasterHub by CastDeck</span>
          <div>
            <span>Powered by </span>
            <a
              href="https://hi.oktaa.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amberSignal hover:text-amberHover transition-colors font-semibold"
            >
              oktaamyid
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
