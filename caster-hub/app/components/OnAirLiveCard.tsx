"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TrackThumb } from "@/app/components/TrackThumb";
import type { StationItem } from "@/lib/queries";

interface RecentTrack {
  video_id?: string;
  title: string;
  artist: string;
  thumbnail_url?: string;
  time_ago: string;
}

interface OnAirLiveCardProps {
  initialLiveStations: StationItem[];
  initialOnlineCount: number;
  initialRecentAired: RecentTrack[];
}

function getNowPlayingThumb(st: StationItem): string {
  const direct = st.now_playing?.thumbnail_url?.trim() || "";
  if (direct.startsWith("http")) {
    return direct;
  }
  const vid = st.now_playing?.video_id?.trim() || "";
  if (vid.length >= 6 && /^[a-zA-Z0-9_-]+$/.test(vid)) {
    return `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
  }
  return "";
}

export function OnAirLiveCard({
  initialLiveStations,
  initialOnlineCount,
  initialRecentAired,
}: OnAirLiveCardProps) {
  const [liveStations, setLiveStations] = useState<StationItem[]>(initialLiveStations);
  const [onlineCount, setOnlineCount] = useState<number>(initialOnlineCount);
  const [recentAired, setRecentAired] = useState<RecentTrack[]>(initialRecentAired);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const [stRes, netRes] = await Promise.all([
          fetch("/api/v1/stations", { cache: "no-store" }),
          fetch("/api/v1/network-stats", { cache: "no-store" }),
        ]);
        if (!active) return;

        if (stRes.ok) {
          const stJson = (await stRes.json()) as {
            stations?: StationItem[];
            online_count?: number;
          };
          if (Array.isArray(stJson.stations)) {
            const live = stJson.stations.filter(
              (s) => s.is_online && s.now_playing && s.now_playing.title
            );
            setLiveStations(live);
            setOnlineCount(
              typeof stJson.online_count === "number"
                ? stJson.online_count
                : stJson.stations.filter((s) => s.is_online).length
            );
          }
        }

        if (netRes.ok) {
          const netJson = (await netRes.json()) as { live_ticker?: RecentTrack[] };
          if (Array.isArray(netJson.live_ticker)) {
            setRecentAired(netJson.live_ticker.slice(0, 4));
          }
        }
      } catch {
        // Silent retry on next interval
      }
    };

    const timer = setInterval(refresh, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const isLive = liveStations.length > 0;
  const featured = liveStations[0];

  return (
    <section
      className={`rounded-2xl bg-slateDeck border overflow-hidden transition-colors ${
        isLive ? "border-emerald-500/35" : "border-borderLine"
      }`}
    >
      <div className="px-5 py-3.5 border-b border-borderLine/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border ${
              isLive
                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                : "bg-amberSignal/15 text-amberSignal border-amberSignal/30"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLive ? "bg-emerald-400 animate-pulse" : "bg-amberSignal"
              }`}
            />
            {isLive ? "ON AIR · SEDANG DIPUTAR" : "SIARAN TERBARU"}
          </span>
          <h2 className="text-sm font-bold text-white">
            {isLive
              ? liveStations.length === 1
                ? featured.station_name
                : `${liveStations.length} Studio Sedang Mengudara`
              : onlineCount > 0
              ? `${onlineCount} Studio Online (Standby)`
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
        {liveStations.length === 1 && featured ? (
          /* Single Active Studio: Full-Width Featured Now-Playing Card */
          <Link
            href={`/station/${featured.station_hash}`}
            className="group relative rounded-xl bg-carbon border border-emerald-500/25 hover:border-amberSignal/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all overflow-hidden"
          >
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <div className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden shrink-0 border border-borderLine shadow-lg shadow-black/40">
                <TrackThumb
                  src={getNowPlayingThumb(featured)}
                  alt={featured.now_playing?.title || featured.station_name}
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
                  <span className="truncate font-semibold">
                    DJ {featured.station_name}
                  </span>
                  {featured.now_playing?.duration ? (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400">{featured.now_playing.duration}</span>
                    </>
                  ) : null}
                </div>

                <div className="text-base sm:text-lg font-extrabold text-white truncate group-hover:text-amberSignal transition-colors">
                  {featured.now_playing?.title}
                </div>

                <div className="text-xs sm:text-sm text-zinc-400 truncate">
                  {featured.now_playing?.artist || "Live Studio Broadcast"}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-borderLine/70 shrink-0">
              <span className="text-[11px] font-mono text-zinc-500">
                {featured.total_songs_played.toLocaleString()} lagu diputar
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surfaceControl group-hover:bg-amberSignal group-hover:text-carbon text-zinc-200 border border-borderLine group-hover:border-amberSignal text-xs font-semibold transition-colors">
                <span>Detail Studio</span>
                <span aria-hidden="true">&rarr;</span>
              </span>
            </div>
          </Link>
        ) : liveStations.length > 1 ? (
          /* Multiple Active Studios: Adaptive 2 or 3 Column Live Grid */
          <div
            className={`grid grid-cols-1 gap-3.5 ${
              liveStations.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {liveStations.slice(0, 6).map((st) => (
              <Link
                key={st.station_hash}
                href={`/station/${st.station_hash}`}
                className="group rounded-xl bg-carbon border border-emerald-500/25 hover:border-amberSignal/50 p-3.5 flex items-center gap-3.5 transition-all"
              >
                <div className="relative h-14 w-14 rounded-lg overflow-hidden shrink-0 border border-borderLine">
                  <TrackThumb
                    src={getNowPlayingThumb(st)}
                    alt={st.now_playing?.title || st.station_name}
                    size={56}
                    className="h-14 w-14"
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
                    {st.now_playing?.artist || "Live Studio Broadcast"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : recentAired.length > 0 ? (
          /* Standby: Recent Aired Tracks */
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
  );
}
