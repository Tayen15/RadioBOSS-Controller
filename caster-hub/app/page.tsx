import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { TrackThumb } from "@/app/components/TrackThumb";
import { OnAirLiveCard } from "@/app/components/OnAirLiveCard";
import {
  getChartsData,
  getNetworkStatsData,
  getStationsData,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [chartsRes, networkData, stationsRes] = await Promise.all([
    getChartsData("top50", 15).catch(() => null),
    getNetworkStatsData().catch(() => null),
    getStationsData().catch(() => null),
  ]);

  const tracks = chartsRes?.tracks || [];
  const stats = networkData?.stats || {
    total_airtime_hours: 0,
    total_songs_dispatched: 0,
    total_music_hours: 0,
    total_cache_saved_gb: 0,
    active_stations_online: 0,
  };
  const recentAired = (networkData?.live_ticker || []).slice(0, 4);
  const liveStations = (stationsRes?.stations || []).filter(
    (s) => s.is_online && s.now_playing && s.now_playing.title
  );
  const onlineStations = (stationsRes?.stations || []).filter((s) => s.is_online);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar activeStationsOnline={stats.active_stations_online} currentPath="/" />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-8">
        {/* 1. Network Metrics Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slateDeck border border-borderLine rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Total Jam Terbang
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_airtime_hours.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Jam</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Akumulasi siaran studio CastDeck
            </div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Lagu Disiarkan
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_songs_dispatched.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Track</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Dikirim langsung ke RadioBOSS
            </div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Durasi Musik Mengudara
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_music_hours.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Jam</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Total waktu tayang audio studio
            </div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Hemat Kuota Cache
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_cache_saved_gb.toLocaleString()}{" "}
              <span className="text-xs text-emerald-400 font-semibold">GB</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Berkat Smart Studio Cache lokal
            </div>
          </div>
        </section>

        {/* 2. Dedicated ON AIR Live Broadcast Card (Auto-Refreshes Every 15s) */}
        <OnAirLiveCard
          initialLiveStations={liveStations}
          initialOnlineCount={onlineStations.length}
          initialRecentAired={recentAired}
        />

        {/* 3. Top Hits Radio — 3-Column Visual Grid (Reference: Image 3 in Dark Studio Theme) */}
        <section className="relative rounded-3xl bg-slateDeck/75 border border-borderLine p-5 sm:p-8 overflow-hidden">
          {/* Subtle studio ambient glow */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-[420px] rounded-full bg-amberSignal/[0.08] blur-3xl"
            aria-hidden="true"
          />

          {/* Centered Editorial Header */}
          <div className="relative text-center max-w-xl mx-auto space-y-2 mb-7 sm:mb-9">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              CasterHub Top Hits
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Deretan lagu paling sering diputar di seluruh stasiun radio jaringan CastDeck minggu ini.
            </p>
          </div>

          {/* 3-Column Visual Track Cards */}
          {tracks.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 text-xs">
              Sedang mengagregasi data pemutaran stasiun...
            </div>
          ) : (
            <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {tracks.map((t) => {
                const isTop3 = t.rank <= 3;
                return (
                  <div
                    key={t.video_id}
                    className="group rounded-xl bg-carbon/90 border border-borderLine hover:border-amberSignal/45 hover:bg-carbon p-3 flex items-center gap-3.5 transition-all"
                  >
                    <span
                      className={`font-mono text-sm font-bold w-6 text-center shrink-0 ${
                        isTop3 ? "text-amberSignal" : "text-zinc-500"
                      }`}
                    >
                      {t.rank}
                    </span>

                    <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-borderLine/80 bg-control">
                      <TrackThumb
                        src={t.thumbnail_url}
                        alt={t.title}
                        size={48}
                        className="h-12 w-12"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-white truncate group-hover:text-amberSignal transition-colors">
                        {t.title}
                      </div>
                      <div className="text-xs text-zinc-400 truncate mt-0.5">
                        {t.artist}
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-1">
                      <div className="font-mono text-[11px] font-semibold text-zinc-300">
                        {t.total_plays}x
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500">
                        {t.unique_stations} st
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Centered CTA to Full /charts Page */}
          <div className="relative mt-7 flex justify-center">
            <Link
              href="/charts"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-control hover:bg-amberSignal hover:text-carbon text-zinc-200 border border-borderLine hover:border-amberSignal font-semibold text-xs sm:text-sm transition-colors"
            >
              <span>Lihat Semua Chart (Top 50)</span>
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
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
