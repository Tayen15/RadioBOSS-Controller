import Link from "next/link";
import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";
import { TrackThumb } from "@/app/components/TrackThumb";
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

        {/* 2. Dedicated ON AIR Live Broadcast Card */}
        <section className="rounded-2xl bg-slateDeck border border-borderLine overflow-hidden">
          <div className="px-5 py-4 border-b border-borderLine/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                  liveStations.length > 0
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-amberSignal/15 text-amberSignal border-amberSignal/30"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    liveStations.length > 0
                      ? "bg-emerald-400 animate-pulse"
                      : "bg-amberSignal"
                  }`}
                />
                {liveStations.length > 0 ? "ON AIR · LIVE" : "SIARAN TERBARU"}
              </span>
              <h2 className="text-sm font-bold text-white">
                {liveStations.length > 0
                  ? `${liveStations.length} Stasiun Sedang Mengudara`
                  : onlineStations.length > 0
                  ? `${onlineStations.length} Stasiun Online (Standby)`
                  : "Putaran Terakhir di Jaringan"}
              </h2>
            </div>

            <Link
              href="/stations"
              className="text-xs font-medium text-zinc-400 hover:text-amberSignal transition-colors inline-flex items-center gap-1"
            >
              <span>Lihat semua stasiun</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          <div className="p-4 sm:p-5">
            {liveStations.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {liveStations.slice(0, 6).map((st) => {
                  const vid = st.now_playing?.video_id || "";
                  const thumb =
                    vid.length >= 6
                      ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`
                      : "";
                  return (
                    <Link
                      key={st.station_hash}
                      href={`/station/${st.station_hash}`}
                      className="group rounded-xl bg-carbon border border-emerald-500/25 hover:border-amberSignal/50 p-3.5 flex items-center gap-3.5 transition-all"
                    >
                      <div className="relative h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-borderLine">
                        <TrackThumb
                          src={thumb}
                          alt={st.now_playing?.title || st.station_name}
                          size={48}
                          className="h-12 w-12"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                          <span className="truncate">{st.station_name}</span>
                        </div>
                        <div className="text-sm font-bold text-white truncate mt-0.5 group-hover:text-amberSignal transition-colors">
                          {st.now_playing?.title}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          {st.now_playing?.artist || "Live Studio Stream"}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : recentAired.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentAired.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-xl bg-carbon border border-borderLine p-3 flex items-center gap-3"
                  >
                    <div className="h-11 w-11 rounded-lg overflow-hidden shrink-0 border border-borderLine">
                      <TrackThumb
                        src={item.thumbnail_url}
                        alt={item.title}
                        size={44}
                        className="h-11 w-11"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {item.artist}
                      </div>
                      <div className="text-[10px] font-mono text-amberSignal mt-0.5">
                        {item.time_ago}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-zinc-500">
                Belum ada stasiun yang sedang mengudara saat ini.
              </div>
            )}
          </div>
        </section>

        {/* 3. Top Hits Radio — 3-Column Visual Grid (Reference: Image 3 in Dark Studio Theme) */}
        <section className="relative rounded-3xl bg-slateDeck/75 border border-borderLine p-5 sm:p-8 overflow-hidden">
          {/* Subtle studio ambient glow */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-[420px] rounded-full bg-amberSignal/[0.08] blur-3xl"
            aria-hidden="true"
          />

          {/* Centered Editorial Header */}
          <div className="relative text-center max-w-xl mx-auto space-y-2.5 mb-7 sm:mb-9">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              CasterHub Top Hits
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Deretan lagu paling sering diputar di seluruh stasiun radio jaringan CastDeck minggu ini.
            </p>
            <div className="pt-1 flex justify-center">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono text-amberSignal bg-amberSignal/10 border border-amberSignal/25 px-3 py-1 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-amberSignal" />
                Top 15 Pilihan Siaran · Diperbarui Real-Time
              </span>
            </div>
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
                        className="h-12 w-12 group-hover:scale-105 transition-transform duration-300"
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

        {/* 4. Compact CastDeck Desktop CTA Banner */}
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
