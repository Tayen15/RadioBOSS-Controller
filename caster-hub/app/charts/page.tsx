import type { Metadata } from "next";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { getChartsData, getNetworkStatsData } from "@/lib/queries";
import { ChartsExplorer } from "./ChartsExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Top Hits Chart — CasterHub by CastDeck",
  description:
    "Tangga lagu radio paling banyak diputar di seluruh stasiun jaringan CastDeck & CasterHub.",
};

export default async function ChartsPage() {
  const [weeklyRes, trendingRes, allTimeRes, networkData] = await Promise.all([
    getChartsData("top50", 50).catch(() => null),
    getChartsData("trending", 50).catch(() => null),
    getChartsData("alltime", 50).catch(() => null),
    getNetworkStatsData().catch(() => null),
  ]);

  const activeStationsOnline = networkData?.stats?.active_stations_online ?? 0;
  const nowLabel = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

  return (
    <div className="min-h-screen flex flex-col justify-between bg-carbon">
      <Navbar activeStationsOnline={activeStationsOnline} currentPath="/charts" />

      <main className="flex-1 w-full relative">
        {/* Warm Dark Studio Top Glow */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-amberSignal/[0.09] via-amberSignal/[0.02] to-transparent"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 py-8 sm:py-10 space-y-8">
          {/* Editorial Header */}
          <header className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono text-zinc-300 bg-slateDeck/90 border border-borderLine px-3 py-1 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-amberSignal" />
              <span>Diperbarui pukul {nowLabel} WIB</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              CasterHub Top Hits
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Peringkat lagu radio berdasarkan total pemutaran nyata dan sebaran stasiun aktif di jaringan CastDeck.
            </p>
          </header>

          <ChartsExplorer
            weeklyTracks={weeklyRes?.tracks || []}
            trendingTracks={trendingRes?.tracks || []}
            allTimeTracks={allTimeRes?.tracks || []}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
