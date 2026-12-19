import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { getStationsData } from "@/lib/queries";

export const dynamic = "force-dynamic";

interface StationCardItem {
  station_hash: string;
  station_name: string;
  is_online: boolean;
  app_version?: string;
  now_playing?: { title: string; artist?: string } | null;
  total_airtime_formatted: string;
  total_songs_played: number;
  cache_saved_mb: number;
}

export default async function StationsPage() {
  const data = await getStationsData().catch(() => ({ stations: [], online_count: 0 }));
  const stations = (data.stations || []) as StationCardItem[];
  const onlineCount = data.online_count || 0;

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar activeStationsOnline={onlineCount} currentPath="/stations" />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-borderLine gap-3">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Direktori Stasiun Radio</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Daftar studio &amp; penyiar yang terhubung dalam jaringan CastDeck &times; CasterHub.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono bg-surfaceControl border border-borderLine px-3 py-1.5 rounded-lg text-zinc-300">
              Terdaftar: <strong className="text-white">{stations.length}</strong>
            </span>
            <span className="text-xs font-mono bg-emerald-400/10 border border-emerald-400/20 px-3 py-1.5 rounded-lg text-emerald-400">
              Online: <strong className="text-emerald-300">{onlineCount}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.length === 0 ? (
            <div className="col-span-full py-12 text-center text-zinc-500 text-xs">
              Belum ada stasiun yang terhubung ke jaringan.
            </div>
          ) : (
            stations.map((st) => (
              <div
                key={st.station_hash}
                className={`bg-slateDeck border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition ${
                  st.is_online
                    ? "border-amberSignal/35 shadow-lg shadow-amberSignal/5"
                    : "border-borderLine opacity-85"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                        !st.is_online
                          ? "bg-zinc-800 text-zinc-400 border border-zinc-700"
                          : st.now_playing
                          ? "bg-emerald-400/15 text-emerald-400 border border-emerald-400/30"
                          : "bg-amberSignal/15 text-amberSignal border border-amberSignal/30"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          !st.is_online
                            ? "bg-zinc-500"
                            : st.now_playing
                            ? "bg-emerald-400 animate-pulse"
                            : "bg-amberSignal"
                        }`}
                      />
                      {!st.is_online
                        ? "Offline"
                        : st.now_playing
                        ? "On-Air"
                        : "Standby"}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      CastDeck v{st.app_version || "1.0.0"}
                    </span>
                  </div>

                  <h2 className="font-bold text-base text-white tracking-tight truncate">
                    {st.station_name}
                  </h2>
                  <div className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                    ID: {st.station_hash}
                  </div>
                </div>

                {st.is_online && st.now_playing ? (
                  <div className="bg-carbon border border-borderLine rounded-xl p-3 text-xs">
                    <div className="text-[10px] text-amberSignal font-mono font-semibold">
                      Sedang mengudara
                    </div>
                    <div className="font-semibold text-white truncate mt-0.5">
                      {st.now_playing.title}
                    </div>
                    <div className="text-zinc-400 text-[11px] truncate">
                      {st.now_playing.artist || "Studio Music"}
                    </div>
                  </div>
                ) : (
                  <div className="bg-carbon/50 border border-borderLine/50 rounded-xl p-3 text-xs text-zinc-500">
                    Studio sedang standby atau belum memutar lagu.
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-borderLine text-center font-mono">
                  <div>
                    <div className="text-[10px] text-zinc-400">Jam Terbang</div>
                    <div className="text-xs font-bold text-amberSignal mt-0.5">
                      {st.total_airtime_formatted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">Total Lagu</div>
                    <div className="text-xs font-bold text-white mt-0.5">
                      {st.total_songs_played.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">Hemat Cache</div>
                    <div className="text-xs font-bold text-emerald-400 mt-0.5">
                      {st.cache_saved_mb > 1024
                        ? `${(st.cache_saved_mb / 1024).toFixed(1)} GB`
                        : `${st.cache_saved_mb} MB`}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/station/${st.station_hash}`}
                  className="w-full bg-surfaceControl hover:bg-amberSignal hover:text-carbon text-zinc-200 border border-borderLine hover:border-amberSignal font-semibold text-xs py-2.5 px-3 rounded-xl text-center transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Dengar Live &amp; Kirim Request</span>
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
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            ))
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
