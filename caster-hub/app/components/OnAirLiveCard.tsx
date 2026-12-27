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
        const ts = Date.now();
        const [stRes, netRes] = await Promise.all([
          fetch(`/api/v1/stations?_=${ts}`, { cache: "no-store" }),
          fetch(`/api/v1/network-stats?_=${ts}`, { cache: "no-store" }),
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
        // Retry silently on next poll cycle
      }
    };

    // Hydrate fresh live state immediately so cached HTML never shows stale tracks
    void refresh();

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };

    const timer = setInterval(refresh, 10000);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, []);

  const isLive = liveStations.length > 0;
  const featured = liveStations[0];
  const featuredThumb = featured ? getNowPlayingThumb(featured) : "";

  return (
    <section className="relative rounded-2xl bg-slateDeck border border-borderLine overflow-hidden">
      {/* Subtle ambient cover wash for single active studio — contained strictly inside surface */}
      {liveStations.length === 1 && featuredThumb ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={featuredThumb}
            alt=""
            className="h-full w-full object-cover scale-125 blur-3xl opacity-[0.14] saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-carbon/90 via-slateDeck/85 to-slateDeck/95" />
        </div>
      ) : null}

      {/* Top Utility Bar */}
      <div className="relative px-5 sm:px-6 py-3 border-b border-borderLine/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-wide px-2.5 py-0.5 rounded-full ${
              isLive
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-amberSignal/15 text-amberSignal"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isLive ? "bg-emerald-400 animate-pulse" : "bg-amberSignal"
              }`}
            />
            {isLive ? "ON AIR" : "TERBARU"}
          </span>

          <span className="text-xs sm:text-sm font-semibold text-zinc-200 truncate">
            {isLive
              ? liveStations.length === 1
                ? `DJ ${featured.station_name}`
                : `${liveStations.length} Studio Mengudara`
              : onlineCount > 0
              ? `${onlineCount} Studio Standby`
              : "Putaran Terakhir Jaringan"}
          </span>
        </div>

        <Link
          href="/stations"
          className="text-xs font-medium text-zinc-400 hover:text-amberSignal transition-colors inline-flex items-center gap-1 shrink-0"
        >
          <span>Semua stasiun</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      {/* Main Stage (Single unified surface, zero nested cards) */}
      <div className="relative">
        {liveStations.length === 1 && featured ? (
          <Link
            href={`/station/${featured.station_hash}`}
            className="group px-5 sm:px-6 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
              <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-xl overflow-hidden shrink-0 shadow-[0_12px_28px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
                <TrackThumb
                  src={featuredThumb}
                  alt={featured.now_playing?.title || featured.station_name}
                  size={96}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <span className="inline-flex items-end gap-[2.5px] h-3" aria-hidden="true">
                    <span className="w-[2.5px] h-2 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="w-[2.5px] h-3 bg-amberSignal rounded-full animate-pulse [animation-delay:150ms]" />
                    <span className="w-[2.5px] h-1.5 bg-emerald-400 rounded-full animate-pulse [animation-delay:300ms]" />
                  </span>
                  <span className="text-emerald-400 font-medium">Sedang diputar</span>
                  {featured.now_playing?.duration ? (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span className="tabular-nums">{featured.now_playing.duration}</span>
                    </>
                  ) : null}
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate group-hover:text-amberSignal transition-colors">
                  {featured.now_playing?.title}
                </h3>

                <p className="text-sm sm:text-base text-zinc-300 truncate">
                  {featured.now_playing?.artist || "Live Studio Broadcast"}
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-borderLine/60 shrink-0">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amberSignal text-carbon font-bold text-xs sm:text-sm group-hover:bg-amberHover transition-colors">
                <span>Buka Studio</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  &rarr;
                </span>
              </span>
              <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                {featured.total_songs_played.toLocaleString()} lagu · {featured.total_airtime_formatted}
              </span>
            </div>
          </Link>
        ) : liveStations.length > 1 ? (
          <div className="divide-y divide-borderLine/70">
            {liveStations.slice(0, 6).map((st) => (
              <Link
                key={st.station_hash}
                href={`/station/${st.station_hash}`}
                className="group px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.025] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0 ring-1 ring-white/10">
                    <TrackThumb
                      src={getNowPlayingThumb(st)}
                      alt={st.now_playing?.title || st.station_name}
                      size={48}
                      className="h-12 w-12"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm sm:text-base font-bold text-white truncate group-hover:text-amberSignal transition-colors">
                      {st.now_playing?.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate mt-0.5">
                      {st.now_playing?.artist || "Live Studio Broadcast"}
                      <span className="text-zinc-600 mx-1.5">·</span>
                      <span className="text-emerald-400 font-mono">DJ {st.station_name}</span>
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-zinc-400 group-hover:text-amberSignal transition-colors shrink-0">
                  Buka &rarr;
                </span>
              </Link>
            ))}
          </div>
        ) : recentAired.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-borderLine/60">
            {recentAired.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="px-5 py-4 flex items-center gap-3.5"
              >
                <div className="h-11 w-11 rounded-lg overflow-hidden shrink-0 ring-1 ring-white/10">
                  <TrackThumb
                    src={item.thumbnail_url}
                    alt={item.title}
                    size={44}
                    className="h-11 w-11"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-white truncate">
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
          <div className="px-6 py-8 text-center text-xs text-zinc-500">
            Belum ada studio yang sedang mengudara saat ini.
          </div>
        )}
      </div>
    </section>
  );
}
