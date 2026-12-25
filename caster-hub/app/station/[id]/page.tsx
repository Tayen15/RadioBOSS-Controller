import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { TrackThumb } from "@/app/components/TrackThumb";
import { getStationDetailData } from "@/lib/queries";
import { ShareStationButton } from "./ShareStationButton";

export const revalidate = 15;

export default async function StationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getStationDetailData(id).catch(() => null);
  const station = data?.station ?? null;
  const activeStationsOnline = data?.active_stations_online ?? 0;
  const recentTracks = data?.recent_tracks ?? [];
  const topTracks = data?.top_tracks ?? [];

  const stationName =
    station?.station_name || `Stasiun #${id.slice(0, 6).toUpperCase()}`;
  const isOnline = station?.is_online ?? false;
  const nowPlaying = station?.now_playing?.title ? station.now_playing : null;
  const nowThumb =
    nowPlaying?.thumbnail_url && nowPlaying.thumbnail_url.startsWith("http")
      ? nowPlaying.thumbnail_url
      : nowPlaying?.video_id && nowPlaying.video_id.length >= 6
      ? `https://i.ytimg.com/vi/${nowPlaying.video_id}/hqdefault.jpg`
      : "";

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans">
      <Navbar activeStationsOnline={activeStationsOnline} currentPath="/stations" />

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6">
        {/* Breadcrumb & Share */}
        <div className="flex items-center justify-between gap-3 text-xs font-mono">
          <Link
            href="/stations"
            className="text-zinc-400 hover:text-white transition inline-flex items-center gap-1.5"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Kembali ke Direktori Stasiun</span>
          </Link>
          <ShareStationButton />
        </div>

        {/* Studio Hero Card */}
        <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 border ${
                    !isOnline
                      ? "bg-zinc-800 text-zinc-400 border-zinc-700"
                      : nowPlaying
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-amberSignal/15 text-amberSignal border-amberSignal/30"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      !isOnline
                        ? "bg-zinc-500"
                        : nowPlaying
                        ? "bg-emerald-400 animate-pulse"
                        : "bg-amberSignal"
                    }`}
                  />
                  {!isOnline
                    ? "OFFLINE"
                    : nowPlaying
                    ? "ON AIR · LIVE"
                    : "STANDBY"}
                </span>
                <span className="text-[11px] font-mono text-zinc-500">
                  CastDeck v{station?.app_version || "1.2.0"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                {stationName}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Profil studio siaran dan riwayat rotasi musik jaringan CasterHub.
              </p>
            </div>

            {/* Studio Metrics */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 font-mono text-xs shrink-0">
              <div className="bg-carbon border border-borderLine rounded-xl px-3.5 py-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Jam Terbang</div>
                <div className="text-sm font-bold text-amberSignal mt-1">
                  {station?.total_airtime_formatted || "0j 0m"}
                </div>
              </div>
              <div className="bg-carbon border border-borderLine rounded-xl px-3.5 py-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Lagu Diputar</div>
                <div className="text-sm font-bold text-white mt-1">
                  {(station?.total_songs_played || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-carbon border border-borderLine rounded-xl px-3.5 py-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Hemat Cache</div>
                <div className="text-sm font-bold text-emerald-400 mt-1">
                  {(station?.cache_saved_mb || 0).toLocaleString()} MB
                </div>
              </div>
            </div>
          </div>

          {/* Now Playing Live Spotlight */}
          {isOnline && nowPlaying ? (
            <div className="rounded-xl bg-carbon border border-emerald-500/30 p-4 sm:p-5 flex items-center gap-4">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden shrink-0 border border-borderLine shadow-lg shadow-black/40">
                <TrackThumb
                  src={nowThumb}
                  alt={nowPlaying.title || stationName}
                  size={80}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
                  <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                    <span className="w-[2.5px] h-2 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="w-[2.5px] h-3 bg-amberSignal rounded-full animate-pulse [animation-delay:150ms]" />
                    <span className="w-[2.5px] h-1.5 bg-emerald-400 rounded-full animate-pulse [animation-delay:300ms]" />
                  </span>
                  <span className="font-semibold uppercase tracking-wider">
                    Sedang Diputar di Studio
                  </span>
                  {nowPlaying.duration ? (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400">{nowPlaying.duration}</span>
                    </>
                  ) : null}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-white truncate">
                  {nowPlaying.title}
                </div>
                <div className="text-xs sm:text-sm text-zinc-400 truncate">
                  {nowPlaying.artist || "Live Studio Broadcast"}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-carbon border border-borderLine p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-300">
                  {isOnline
                    ? "Studio terhubung dan dalam mode standby"
                    : "Studio sedang tidak mengudara saat ini"}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Lagu yang diputar di RadioBOSS akan muncul otomatis di sini saat siaran aktif.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 2-Column Studio History & Top Rotation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Tracks Played */}
          <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Riwayat Putaran Terakhir</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Daftar lagu terakhir yang disiarkan dari studio ini.
              </p>
            </div>

            {recentTracks.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                Belum ada riwayat putaran lagu tercatat untuk studio ini.
              </div>
            ) : (
              <div className="divide-y divide-borderLine/70">
                {recentTracks.map((t, idx) => (
                  <div
                    key={`${t.video_id}-${idx}`}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-borderLine">
                        <TrackThumb
                          src={t.thumbnail_url}
                          alt={t.title}
                          size={40}
                          className="h-10 w-10"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-white truncate">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">{t.artist}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                      {t.time_ago}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Top Tracks of This Studio */}
          <section className="bg-slateDeck border border-borderLine rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Lagu Teratas Studio Ini</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Lagu yang paling sering masuk rotasi siaran {stationName}.
              </p>
            </div>

            {topTracks.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                Belum ada data rotasi lagu teratas untuk studio ini.
              </div>
            ) : (
              <div className="divide-y divide-borderLine/70">
                {topTracks.map((t) => (
                  <div
                    key={t.video_id || t.rank}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono font-bold text-xs w-5 h-5 flex items-center justify-center rounded shrink-0 ${
                          t.rank === 1
                            ? "bg-amberSignal text-carbon"
                            : t.rank === 2
                            ? "bg-zinc-300 text-carbon"
                            : t.rank === 3
                            ? "bg-amber-800 text-amber-200"
                            : "bg-surfaceControl text-zinc-400"
                        }`}
                      >
                        {t.rank}
                      </span>
                      <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-borderLine">
                        <TrackThumb
                          src={t.thumbnail_url}
                          alt={t.title}
                          size={40}
                          className="h-10 w-10"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-white truncate">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">{t.artist}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-amberSignal font-semibold shrink-0">
                      {t.plays.toLocaleString()}×
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
