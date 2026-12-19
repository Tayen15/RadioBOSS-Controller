import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { getChartsData, getNetworkStatsData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [chartsRes, networkData] = await Promise.all([
    getChartsData("top50", 20).catch(() => null),
    getNetworkStatsData().catch(() => null),
  ]);
  const tracks = chartsRes?.tracks || [];
  const stats = networkData?.stats || {
    total_airtime_hours: 0,
    total_songs_dispatched: 0,
    total_music_hours: 0,
    total_cache_saved_gb: 0,
    active_stations_online: 0,
  };
  const liveTicker = networkData?.live_ticker || [];

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar activeStationsOnline={stats.active_stations_online} currentPath="/" />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6 sm:space-y-8">
        {/* Network Metrics Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slateDeck border border-borderLine rounded-xl p-4">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Total Jam Terbang
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_airtime_hours.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Jam</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Akumulasi siaran studio CastDeck</div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-xl p-4">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Lagu Disiarkan
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_songs_dispatched.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Track</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Dikirim langsung ke RadioBOSS</div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-xl p-4">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Durasi Musik Mengudara
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_music_hours.toLocaleString()}{" "}
              <span className="text-xs text-amberSignal font-semibold">Jam</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Total waktu tayang audio studio</div>
          </div>

          <div className="bg-slateDeck border border-borderLine rounded-xl p-4">
            <div className="text-xs text-zinc-400 font-medium mb-1">
              Hemat Kuota Cache
            </div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-white">
              {stats.total_cache_saved_gb.toLocaleString()}{" "}
              <span className="text-xs text-emerald-400 font-semibold">GB</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">Berkat Smart Studio Cache lokal</div>
          </div>
        </section>

        {/* Live Network Ticker */}
        {liveTicker.length > 0 && (
          <section className="bg-slateDeck/60 border border-borderLine rounded-xl px-4 py-2.5 flex items-center gap-3 overflow-hidden text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono font-bold shrink-0">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              On-Air
            </span>
            <div className="flex gap-6 truncate text-zinc-300">
              {liveTicker.map((t: { title: string; artist: string; time_ago: string }, i: number) => (
                <span key={i} className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="font-semibold text-white">{t.title}</span>
                  <span className="text-zinc-500">— {t.artist}</span>
                  <span className="text-[10px] text-amberSignal font-mono">({t.time_ago})</span>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Global Radio Top Charts */}
        <section className="bg-slateDeck border border-borderLine rounded-2xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-borderLine gap-3">
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                Tangga Lagu Radio Global
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Lagu paling sering diputar di seluruh stasiun jaringan CastDeck &times; CasterHub.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="bg-amberSignal/15 text-amberSignal border border-amberSignal/30 font-semibold px-3 py-1 rounded-lg">
                Top 50 Mingguan
              </span>
            </div>
          </div>

          <div className="mt-2 divide-y divide-borderLine/80">
            {tracks.length === 0 ? (
              <div className="py-10 text-center text-zinc-500 text-xs">
                Sedang mengagregasi data pemutaran stasiun...
              </div>
            ) : (
              tracks.map(
                (t: {
                  video_id: string;
                  rank: number;
                  title: string;
                  artist: string;
                  album?: string;
                  duration_formatted?: string;
                  total_plays: number;
                  unique_stations: number;
                }) => (
                  <div
                    key={t.video_id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-sm font-bold text-amberSignal w-6 text-center shrink-0">
                        {String(t.rank).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-white truncate">{t.title}</div>
                        <div className="text-xs text-zinc-400 truncate">
                          {t.artist}
                          {t.album ? (
                            <span className="text-zinc-500"> · {t.album}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 text-xs font-mono shrink-0 pl-9 sm:pl-0">
                      {t.duration_formatted && (
                        <span className="text-zinc-400">{t.duration_formatted}</span>
                      )}
                      <span className="bg-control px-2.5 py-1 rounded-md text-zinc-300 border border-borderLine">
                        {t.total_plays}x putar
                      </span>
                      <span className="bg-emerald-400/10 text-emerald-400 px-2 py-1 rounded-md border border-emerald-400/20 text-[11px]">
                        {t.unique_stations} stasiun
                      </span>
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </section>

        {/* Subtle CastDeck Desktop Banner */}
        <section className="rounded-2xl bg-slateDeck/70 border border-borderLine p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white">
              Menjalankan stasiun radio dengan RadioBOSS?
            </h2>
            <p className="text-xs text-zinc-400">
              Pasang CastDeck di komputer studio untuk pencarian lagu cepat, cache MP3 lokal, dan kontrol lewat HP.
            </p>
          </div>
          <Link
            href="/download"
            className="inline-flex items-center justify-center gap-2 bg-amberSignal hover:bg-amberHover text-carbon font-bold text-xs px-4 py-2.5 rounded-xl transition-colors shrink-0"
          >
            <span>Lihat &amp; Unduh CastDeck</span>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
