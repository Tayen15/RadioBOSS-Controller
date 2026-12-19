"use client";

import { useMemo, useState } from "react";
import { TrackThumb } from "@/app/components/TrackThumb";
import type { ChartTrack } from "@/lib/queries";

interface ChartsExplorerProps {
  weeklyTracks: ChartTrack[];
  trendingTracks: ChartTrack[];
  allTimeTracks: ChartTrack[];
}

export function ChartsExplorer({
  weeklyTracks,
  trendingTracks,
  allTimeTracks,
}: ChartsExplorerProps) {
  const [category, setCategory] = useState<"weekly" | "trending" | "alltime">("weekly");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(20);

  const activeTracks = useMemo(() => {
    const base =
      category === "trending"
        ? trendingTracks
        : category === "alltime"
        ? allTimeTracks
        : weeklyTracks;

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [category, query, weeklyTracks, trendingTracks, allTimeTracks]);

  const shown = activeTracks.slice(0, visibleCount);
  const hasMore = visibleCount < activeTracks.length;

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slateDeck border border-borderLine self-start">
          {(
            [
              { id: "weekly", label: "Top 50 Mingguan" },
              { id: "trending", label: "Trending 48 Jam" },
              { id: "alltime", label: "Sepanjang Masa" },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  setVisibleCount(20);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? "bg-amberSignal text-carbon"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul atau artis..."
            className="w-full bg-slateDeck border border-borderLine focus:border-amberSignal/60 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 outline-none transition-colors"
          />
        </div>
      </div>

      {/* 5-Column Visual Album Cover Grid (Reference: Image 4) */}
      {shown.length === 0 ? (
        <div className="py-16 text-center text-zinc-500 text-sm rounded-2xl border border-borderLine bg-slateDeck/50">
          Tidak ada lagu yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {shown.map((track) => {
            const isTop3 = track.rank <= 3;
            return (
              <article
                key={`${category}-${track.video_id}-${track.rank}`}
                className="group flex flex-col space-y-2.5"
              >
                {/* Square 1:1 Cover Card */}
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slateDeck border border-borderLine group-hover:border-amberSignal/50 transition-colors shadow-lg shadow-black/40">
                  <TrackThumb
                    src={track.thumbnail_url}
                    alt={`${track.artist} - ${track.title}`}
                    fill
                    className="group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Subtle bottom gradient for legibility */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Top-Left Rank Badge */}
                  <span
                    className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md font-mono text-xs font-extrabold shadow-md ${
                      isTop3
                        ? "bg-amberSignal text-carbon"
                        : "bg-carbon/85 backdrop-blur-sm text-zinc-100 border border-white/10"
                    }`}
                  >
                    #{track.rank}
                  </span>

                  {/* Bottom-Right Duration Pill */}
                  {track.duration_formatted && track.duration_formatted !== "00:00" && (
                    <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 rounded bg-carbon/80 backdrop-blur-sm font-mono text-[10px] text-zinc-200 border border-white/10">
                      {track.duration_formatted}
                    </span>
                  )}
                </div>

                {/* Track Info */}
                <div className="px-0.5 space-y-1">
                  <h2 className="font-bold text-sm text-white leading-snug line-clamp-1 group-hover:text-amberSignal transition-colors">
                    {track.title}
                  </h2>
                  <p className="text-xs text-zinc-400 line-clamp-1">
                    {track.artist}
                  </p>

                  {/* Play & Station Stats Row */}
                  <div className="pt-1.5 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="text-amberSignal"
                        aria-hidden="true"
                      >
                        <polygon points="6 4 20 12 6 20 6 4" />
                      </svg>
                      <span>{track.total_plays}</span>
                    </span>

                    <span className="px-2 py-0.5 rounded-full bg-slateDeck border border-borderLine text-[10px] text-zinc-300">
                      {track.unique_stations} stasiun
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {hasMore && (
        <div className="pt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 20)}
            className="px-6 py-2.5 rounded-xl bg-slateDeck hover:bg-control text-zinc-200 border border-borderLine font-semibold text-xs sm:text-sm transition-colors"
          >
            Muat lebih banyak ({activeTracks.length - visibleCount} tersisa)
          </button>
        </div>
      )}
    </div>
  );
}
