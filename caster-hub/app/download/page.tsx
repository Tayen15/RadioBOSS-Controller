import type { Metadata } from "next";
import Link from "next/link";
import { getLatestRelease, getRecentReleases } from "@/lib/release";
import { DownloadNavbar } from "./DownloadNavbar";
import { DownloadButtons } from "./DownloadButtons";
import { InteractiveCastDeck } from "./InteractiveCastDeck";
import { DownloadExperience } from "./DownloadExperience";

export const metadata: Metadata = {
  title: "CastDeck — Konsol Siaran Modern untuk RadioBOSS",
  description:
    "Unduh CastDeck untuk Windows dan Linux. Cari lagu dalam hitungan detik, pratinjau cepat, dan kendalikan siaran dari desktop maupun HP.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "CastDeck",
    title: "CastDeck — Konsol Siaran Modern untuk RadioBOSS",
    description:
      "Unduh CastDeck untuk Windows dan Linux. Cari lagu dalam hitungan detik, pratinjau cepat, dan kendalikan siaran dari desktop maupun HP.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CastDeck — Konsol Siaran Modern untuk RadioBOSS",
    description:
      "Unduh CastDeck untuk Windows dan Linux. Cari lagu dalam hitungan detik, pratinjau cepat, dan kendalikan siaran dari desktop maupun HP.",
  },
};

export const revalidate = 600;

export default async function DownloadPage() {
  const [release, recentReleases] = await Promise.all([
    getLatestRelease(),
    getRecentReleases(3),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-carbon text-[#F4F4F6]">
      <DownloadNavbar version={release.version} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 sm:pt-24 pb-12 text-center space-y-6">
          <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-white leading-[1.08]">
            Konsol siaran modern untuk{" "}
            <span className="text-amberSignal">RadioBOSS</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-lg text-zinc-400 leading-relaxed">
            Cari lagu dalam hitungan detik, pratinjau lewat headphone, kirim ke antrean RadioBOSS dengan metadata bersih, dan kendalikan studio dari desktop maupun HP.
          </p>

          <div className="pt-2">
            <DownloadButtons release={release} />
          </div>
        </section>

        {/* Interactive Showcase */}
        <section id="demo" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
          <InteractiveCastDeck />
        </section>

        {/* Interactive Open-List Features, Scroll-Drawn Setup Timeline & What's New */}
        <DownloadExperience releases={recentReleases} latestReleaseUrl={release.releaseUrl} />

        {/* Ecosystem CTA to CasterHub */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-borderLine/70">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
                Terhubung langsung dengan jaringan CasterHub
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Pantau tangga lagu radio global, direktori stasiun yang sedang mengudara, serta analitik jam siar studio secara real-time di CasterHub.
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 bg-amberSignal hover:bg-amberHover text-carbon font-bold text-sm px-6 py-3 rounded-xl transition-colors shrink-0"
            >
              <span>Jelajahi CasterHub</span>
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
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </section>
      </main>

      {/* Dedicated CastDeck Product Footer */}
      <footer className="border-t border-borderLine bg-slateDeck/40 py-6 px-4 sm:px-6 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-zinc-300">CastDeck</span>
            <span>·</span>
            <span className="font-mono">v{release.version}</span>
            <span>·</span>
            <Link href="/" className="text-zinc-400 hover:text-amberSignal transition-colors">
              CasterHub Network
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-300 transition-colors"
            >
              Catatan Rilis
            </a>
            <span>·</span>
            <a
              href="https://hi.oktaa.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amberSignal hover:text-amberHover font-medium transition-colors"
            >
              © {new Date().getFullYear()} oktaamyid
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
