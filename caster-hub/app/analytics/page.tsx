import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { getAnalyticsData } from "@/lib/queries";

export const revalidate = 30;

export default async function AnalyticsPage() {
  const data = await getAnalyticsData().catch(() => null);
  const activeStationsOnline = data?.active_stations_online ?? 0;
  const totalEvents = data?.total_events_analyzed ?? 0;
  const peakWindowLabel = data?.peak_window_label ?? "Menunggu data siaran";
  const peakHours = data?.peak_hours ?? [];
  const timeBelts = data?.time_belts ?? [];
  const topArtists = data?.top_artists ?? [];
  const leaderboard = data?.leaderboard ?? [];

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans">
      <Navbar activeStationsOnline={activeStationsOnline} currentPath="/analytics" />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6 sm:space-y-8">
        <div className="pb-4 border-b border-borderLine flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Analitik Penyiaran Jaringan
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Pola jam sibuk siaran (WIB), distribusi sesi waktu, rotasi artis terpopuler, dan aktivitas DJ CastDeck.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-slateDeck border border-borderLine text-zinc-300">
              {totalEvents.toLocaleString()} Putaran Dianalisis
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amberSignal/10 border border-amberSignal/25 text-amberSignal">
              Puncak: {peakWindowLabel}
            </span>
          </div>
        </div>

        {/* Peak Broadcast Hours (24h WIB) */}
        <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">
                Distribusi Jam Sibuk Siaran (WIB)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Intensitas pemutaran lagu harian dalam blok 2 jam berdasarkan waktu Indonesia Barat (UTC+7).
              </p>
            </div>
            <span className="text-[11px] font-mono text-amberSignal bg-amberSignal/10 border border-amberSignal/20 px-2.5 py-1 rounded-lg self-start sm:self-auto">
              Siklus 24 Jam · WIB
            </span>
          </div>

          {peakHours.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              Belum ada data distribusi jam siaran tercatat.
            </div>
          ) : (
            <div className="pt-4 grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-48">
              {peakHours.map((item, i) => {
                const hasPlays = item.count > 0;
                const heightPct = hasPlays ? Math.max(14, item.weight) : 4;
                const isPeak = hasPlays && item.weight >= 80;
                return (
                  <div
                    key={i}
                    title={`${item.hour} WIB — ${item.count.toLocaleString()} putaran (${item.weight}%)`}
                    className="flex flex-col items-center h-full justify-end group"
                  >
                    <div className="text-[10px] font-mono text-zinc-400 mb-1.5 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                      {hasPlays ? `${item.count}` : "0"}
                    </div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[30px] rounded-t transition-all ${
                        isPeak
                          ? "bg-amberSignal shadow-lg shadow-amberSignal/20"
                          : hasPlays
                          ? "bg-zinc-600/80 group-hover:bg-amberSignal/70 border-t border-zinc-400/50"
                          : "bg-surfaceControl/60 border-t border-borderLine"
                      }`}
                    />
                    <div className="text-[10px] font-mono text-zinc-500 mt-2 truncate">
                      {item.hour.split(":")[0]}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Time Belt Breakdown */}
          {timeBelts.length > 0 && (
            <div className="pt-4 border-t border-borderLine/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {timeBelts.map((belt) => (
                <div
                  key={belt.id}
                  className="rounded-xl bg-carbon border border-borderLine px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-200 truncate">
                      {belt.label}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {belt.count.toLocaleString()} putaran
                    </div>
                  </div>
                  <span className="text-sm font-mono font-bold text-amberSignal shrink-0">
                    {belt.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Artists Rotation & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Artis Paling Sering Diputar</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Proporsi artis dan musisi yang paling mendominasi rotasi siaran jaringan.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {topArtists.length === 0 ? (
                <div className="py-8 text-center text-zinc-500 text-xs">
                  Belum ada data rotasi artis siaran.
                </div>
              ) : (
                topArtists.map((a, idx) => (
                  <div key={`${a.artist}-${idx}`} className="space-y-1.5">
                    <div className="flex justify-between text-xs gap-2">
                      <span className="font-semibold text-zinc-200 truncate">{a.artist}</span>
                      <span className="font-mono text-zinc-400 shrink-0">
                        {a.count.toLocaleString()} putaran ({a.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-carbon rounded-full overflow-hidden border border-borderLine">
                      <div
                        style={{ width: `${Math.min(100, Math.max(2, a.percentage))}%` }}
                        className={`h-full rounded-full ${
                          idx === 0
                            ? "bg-amberSignal"
                            : idx === 1
                            ? "bg-cyan-400"
                            : idx === 2
                            ? "bg-emerald-400"
                            : "bg-zinc-500"
                        }`}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Leaderboard DJ &amp; Stasiun Teraktif</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Studio dengan akumulasi jam terbang siaran tertinggi dalam jaringan.
              </p>
            </div>

            <div className="divide-y divide-borderLine pt-1">
              {leaderboard.length === 0 ? (
                <div className="py-8 text-center text-zinc-500 text-xs">
                  Belum ada akumulasi jam siaran tercatat.
                </div>
              ) : (
                leaderboard.map((lb) => (
                  <Link
                    key={lb.station_hash || lb.rank}
                    href={lb.station_hash ? `/station/${lb.station_hash}` : "/stations"}
                    className="py-2.5 flex items-center justify-between gap-4 hover:bg-carbon/60 -mx-2 px-2 rounded-lg transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono font-bold text-xs w-5 h-5 flex items-center justify-center rounded shrink-0 ${
                          lb.rank === 1
                            ? "bg-amberSignal text-carbon"
                            : lb.rank === 2
                            ? "bg-zinc-300 text-carbon"
                            : lb.rank === 3
                            ? "bg-amber-800 text-amber-200"
                            : "bg-surfaceControl text-zinc-400"
                        }`}
                      >
                        {lb.rank}
                      </span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            lb.is_online ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"
                          }`}
                        />
                        <span className="font-semibold text-sm text-white truncate group-hover:text-amberSignal transition-colors">
                          {lb.station_name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                      <span className="text-amberSignal font-bold">
                        {lb.total_airtime_formatted}
                      </span>
                      <span className="text-zinc-500">
                        {lb.total_songs_played.toLocaleString()} Lagu
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
