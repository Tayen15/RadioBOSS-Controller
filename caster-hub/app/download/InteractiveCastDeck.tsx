"use client";

import { useEffect, useMemo, useState } from "react";

interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  duration: string;
  cached: boolean;
  official: boolean;
  introScript: string;
  outroScript: string;
}

const DEMO_CATALOG: DemoTrack[] = [
  {
    id: "t1",
    title: "Sialan",
    artist: "Adrian Khalif, Juicy Luicy",
    album: "Single",
    durationSec: 234,
    duration: "03:54",
    cached: true,
    official: true,
    introScript:
      "Masih bareng di studio sore ini. Buat kamu yang lagi santai di perjalanan, ini kolaborasi manis dari Adrian Khalif dan Juicy Luicy — Sialan.",
    outroScript:
      "Baru saja mengudara, Sialan dari Adrian Khalif bareng Juicy Luicy. Tetap di frekuensi ini, masih ada deretan lagu pilihan berikutnya.",
  },
  {
    id: "t2",
    title: "Superpowers",
    artist: "Daniel Caesar",
    album: "NEVER ENOUGH",
    durationSec: 174,
    duration: "02:54",
    cached: true,
    official: true,
    introScript:
      "Kita turunkan tempo sebentar biar suasana makin hangat. Ini dia Daniel Caesar lewat nomor lembutnya, Superpowers.",
    outroScript:
      "Itu tadi Superpowers dari Daniel Caesar. Kirim salam dan request lagu favoritmu langsung lewat halaman stasiun CasterHub.",
  },
  {
    id: "t3",
    title: "Lampu Kuning",
    artist: "Juicy Luicy",
    album: "Nonfiksi",
    durationSec: 229,
    duration: "03:49",
    cached: false,
    official: true,
    introScript:
      "Salah satu lagu paling sering diminta pendengar pekan ini. Langsung kita putar dari album Nonfiksi, Juicy Luicy dengan Lampu Kuning.",
    outroScript:
      "Lampu Kuning dari Juicy Luicy baru saja selesai. Sebentar lagi kita lanjut ke lagu berikutnya di antrean siaran.",
  },
  {
    id: "t4",
    title: "Die With A Smile",
    artist: "Lady Gaga, Bruno Mars",
    album: "Single",
    durationSec: 251,
    duration: "04:11",
    cached: true,
    official: true,
    introScript:
      "Duet pop paling ramai dibicarakan di tangga lagu global. Lady Gaga dan Bruno Mars, Die With A Smile, khusus untuk kamu.",
    outroScript:
      "Vokal luar biasa dari Lady Gaga dan Bruno Mars lewat Die With A Smile.",
  },
  {
    id: "t5",
    title: "Sialan (Live Acoustic Session)",
    artist: "Juicy Luicy Studio",
    album: "YouTube Live",
    durationSec: 248,
    duration: "04:08",
    cached: false,
    official: false,
    introScript:
      "Versi akustik spesial langsung dari sesi live studio. Nikmati nuansa berbeda dari Sialan.",
    outroScript: "Itu dia versi live acoustic session yang hangat di telinga.",
  },
];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function InteractiveCastDeck() {
  const [viewMode, setViewMode] = useState<"full" | "mini" | "mobile">("full");
  const [isPlaying, setIsPlaying] = useState(true);
  const [nowPlaying, setNowPlaying] = useState<DemoTrack>(DEMO_CATALOG[0]);
  const [elapsed, setElapsed] = useState(96);
  const [queue, setQueue] = useState<DemoTrack[]>([
    DEMO_CATALOG[1],
    DEMO_CATALOG[3],
  ]);

  const [query, setQuery] = useState("");
  const [includeAll, setIncludeAll] = useState(false);
  const [selected, setSelected] = useState<DemoTrack>(DEMO_CATALOG[2]);
  const [showCue, setShowCue] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= nowPlaying.durationSec) {
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, nowPlaying.durationSec]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_CATALOG.filter((t) => {
      if (!includeAll && !t.official) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
      );
    });
  }, [query, includeAll]);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 2200);
  };

  const handleNextTrack = () => {
    if (queue.length > 0) {
      const [next, ...rest] = queue;
      setNowPlaying(next);
      setQueue(rest);
      setElapsed(0);
      setIsPlaying(true);
      notify(`Mengudara: ${next.artist} - ${next.title}`);
    } else {
      setElapsed(0);
      setIsPlaying(true);
    }
  };

  const handleQueue = (track: DemoTrack, playNext: boolean) => {
    setQueue((prev) => (playNext ? [track, ...prev] : [...prev, track]));
    notify(
      playNext
        ? `Disisipkan Putar Berikutnya: ${track.title}`
        : `Ditambahkan ke Antrean: ${track.title}`
    );
  };

  const pct = Math.min(100, (elapsed / Math.max(1, nowPlaying.durationSec)) * 100);

  return (
    <div className="space-y-4">
      {/* Interactive Mode Switcher */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slateDeck border border-borderLine">
          {(
            [
              { id: "full", label: "Full Studio" },
              { id: "mini", label: "Mini Mode (Ctrl+M)" },
              { id: "mobile", label: "Mobile Remote" },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? "bg-amberSignal text-carbon shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-zinc-400 flex items-center gap-2 min-h-[24px]">
          {feedback ? (
            <span className="font-mono text-amberSignal bg-amberSignal/10 border border-amberSignal/25 px-2.5 py-1 rounded-md">
              {feedback}
            </span>
          ) : (
            <span>Klik tombol putar, cari lagu, atau ganti mode di atas untuk mencoba langsung.</span>
          )}
        </div>
      </div>

      {/* Mode 1: Full Studio Replica */}
      {viewMode === "full" && (
        <div className="rounded-2xl border border-borderLine bg-[#09090B] shadow-2xl shadow-black/70 overflow-hidden">
          {/* Frameless Titlebar */}
          <div className="h-10 px-4 bg-[#121216] border-b border-borderLine flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <span className="font-bold text-white tracking-tight">CastDeck</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                RadioBOSS Terhubung
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("mini")}
                className="px-2.5 py-1 rounded-md bg-control hover:bg-zinc-700 text-zinc-200 font-medium border border-borderLine transition-colors"
                title="Beralih ke Mini Mode"
              >
                Mini
              </button>
              <span className="hidden sm:inline-block px-2 py-1 rounded-md bg-control text-zinc-400 font-mono text-[11px] border border-borderLine">
                v1.1.0
              </span>
            </div>
          </div>

          {/* On-Air Transport Rack */}
          <div className="p-3.5 sm:p-4 bg-[#121216]/70 border-b border-borderLine flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span
                className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border ${
                  isPlaying
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-zinc-800 text-zinc-400 border-zinc-700"
                }`}
              >
                {isPlaying ? "ON-AIR" : "JEDA"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-white truncate">
                  {nowPlaying.artist} — {nowPlaying.title}
                </div>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-amberSignal shrink-0">
                    {formatClock(elapsed)} / {nowPlaying.duration}
                  </span>
                  <div className="h-1.5 flex-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amberSignal rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3.5 py-1.5 rounded-lg bg-amberSignal hover:bg-amberHover text-carbon font-bold text-xs transition-colors"
              >
                {isPlaying ? "Jeda" : "Putar"}
              </button>
              <button
                type="button"
                onClick={handleNextTrack}
                className="px-3 py-1.5 rounded-lg bg-control hover:bg-zinc-700 text-zinc-200 border border-borderLine font-semibold text-xs transition-colors"
              >
                Next &raquo;
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setElapsed(0);
                }}
                className="px-3 py-1.5 rounded-lg bg-control hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/30 text-zinc-400 border border-borderLine font-semibold text-xs transition-colors"
              >
                Stop
              </button>
            </div>
          </div>

          {/* 2-Column Studio Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-borderLine">
            {/* Left: Discovery Search Deck */}
            <div className="lg:col-span-6 p-4 space-y-3 bg-[#09090B]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Cari Lagu Studio</span>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slateDeck border border-borderLine text-[11px]">
                  <button
                    type="button"
                    onClick={() => setIncludeAll(false)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                      !includeAll
                        ? "bg-amberSignal text-carbon"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Lagu Resmi
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeAll(true)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                      includeAll
                        ? "bg-amberSignal text-carbon"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Semua
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik judul atau artis (mis. Juicy Luicy, Bruno Mars)..."
                className="w-full bg-slateDeck border border-borderLine focus:border-amberSignal/60 rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none transition-colors"
              />

              <div className="space-y-1.5 max-h-[270px] overflow-y-auto pr-0.5">
                {filteredCatalog.map((track) => {
                  const isSel = selected.id === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        setSelected(track);
                        setShowCue(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isSel
                          ? "bg-amberSignal/10 border-amberSignal/50"
                          : "bg-slateDeck/80 border-borderLine hover:border-zinc-600"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">
                          {track.artist} · {track.album}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {track.cached && (
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/25 px-1.5 py-0.5 rounded">
                            DISK
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-zinc-400">
                          {track.duration}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Deck Persiapan + Live Queue */}
            <div className="lg:col-span-6 p-4 space-y-3.5 bg-[#0D0D11]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Deck Persiapan</span>
                <button
                  type="button"
                  onClick={() => setShowCue((s) => !s)}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                    showCue
                      ? "bg-amberSignal text-carbon border-amberSignal"
                      : "bg-control text-zinc-300 border-borderLine hover:text-white"
                  }`}
                >
                  {showCue ? "Tutup Cue & Lirik" : "Cue & Lirik"}
                </button>
              </div>

              <div className="rounded-xl bg-slateDeck border border-borderLine p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {selected.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {selected.artist} · {selected.duration}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amberSignal/15 text-amberSignal border border-amberSignal/30 shrink-0">
                    {selected.cached ? "Cache 0ms" : "Stream 320k"}
                  </span>
                </div>

                {showCue ? (
                  <div className="rounded-lg bg-carbon border border-borderLine p-3 space-y-2 text-xs">
                    <div>
                      <div className="font-mono text-[10px] text-amberSignal font-bold">
                        Naskah Intro Penyiar
                      </div>
                      <p className="text-zinc-300 leading-relaxed mt-0.5">
                        &ldquo;{selected.introScript}&rdquo;
                      </p>
                    </div>
                    <div className="pt-2 border-t border-borderLine">
                      <div className="font-mono text-[10px] text-emerald-400 font-bold">
                        Naskah Outro
                      </div>
                      <p className="text-zinc-400 leading-relaxed mt-0.5">
                        &ldquo;{selected.outroScript}&rdquo;
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQueue(selected, true)}
                      className="py-2 px-3 rounded-lg bg-amberSignal hover:bg-amberHover text-carbon font-bold text-xs transition-colors"
                    >
                      Putar Berikutnya
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQueue(selected, false)}
                      className="py-2 px-3 rounded-lg bg-control hover:bg-zinc-700 text-zinc-200 border border-borderLine font-semibold text-xs transition-colors"
                    >
                      Tambah ke Antrean
                    </button>
                  </div>
                )}
              </div>

              {/* Live Queue Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="font-semibold text-zinc-300">
                    Antrean RadioBOSS ({queue.length})
                  </span>
                  <span className="font-mono">Playlist 1</span>
                </div>
                <div className="space-y-1 max-h-[120px] overflow-y-auto">
                  {queue.length === 0 ? (
                    <div className="text-xs text-zinc-500 py-3 text-center border border-dashed border-borderLine rounded-lg">
                      Antrean kosong. Klik Putar Berikutnya untuk menambahkan lagu.
                    </div>
                  ) : (
                    queue.map((q, idx) => (
                      <div
                        key={`${q.id}-${idx}`}
                        className="px-3 py-1.5 rounded-lg bg-carbon border border-borderLine flex items-center justify-between text-xs"
                      >
                        <div className="truncate text-zinc-200">
                          <span className="font-mono text-zinc-500 mr-2">
                            {idx + 1}.
                          </span>
                          {q.artist} — {q.title}
                        </div>
                        <span className="font-mono text-[11px] text-zinc-500 shrink-0 ml-2">
                          {q.duration}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Compact Always-on-Top Mini Mode */}
      {viewMode === "mini" && (
        <div className="relative rounded-2xl border border-borderLine bg-[#0C0C10] p-6 sm:p-10 min-h-[340px] flex flex-col items-center justify-center overflow-hidden">
          {/* Simulated blurred RadioBOSS background grid */}
          <div className="absolute inset-4 rounded-xl border border-zinc-800/70 bg-zinc-950/60 p-4 opacity-45 pointer-events-none select-none">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3 text-[11px] font-mono text-zinc-500">
              <span>RadioBOSS Studio Workspace (Latar Belakang)</span>
              <span>Always-on-Top Overlay</span>
            </div>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((r) => (
                <div key={r} className="h-6 rounded bg-zinc-900/90 border border-zinc-800/60" />
              ))}
            </div>
          </div>

          {/* Actual 468px Mini Mode Floating Deck */}
          <div className="relative z-10 w-full max-w-[468px] rounded-2xl bg-[#121216] border border-amberSignal/40 shadow-2xl shadow-black/90 p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">CastDeck</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amberSignal/15 text-amberSignal border border-amberSignal/30">
                  MINI · PINNED
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewMode("full")}
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-control hover:bg-zinc-700 text-zinc-200 border border-borderLine transition-colors"
              >
                Perbesar
              </button>
            </div>

            <div className="rounded-xl bg-carbon border border-borderLine p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-white truncate">
                  {nowPlaying.artist} — {nowPlaying.title}
                </div>
                <span className="font-mono text-[11px] text-amberSignal shrink-0">
                  {formatClock(elapsed)} / {nowPlaying.duration}
                </span>
              </div>
              <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amberSignal rounded-full transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3 py-1.5 rounded-lg bg-amberSignal hover:bg-amberHover text-carbon font-bold text-xs"
              >
                {isPlaying ? "Jeda" : "Putar"}
              </button>
              <button
                type="button"
                onClick={handleNextTrack}
                className="px-2.5 py-1.5 rounded-lg bg-control hover:bg-zinc-700 text-zinc-200 border border-borderLine font-semibold text-xs"
              >
                Next
              </button>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setViewMode("full");
                }}
                placeholder="Cari cepat lalu Enter..."
                className="flex-1 min-w-0 bg-carbon border border-borderLine rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-amberSignal/60"
              />
            </div>
          </div>
        </div>
      )}

      {/* Mode 3: Mobile Companion WebApp Preview */}
      {viewMode === "mobile" && (
        <div className="rounded-2xl border border-borderLine bg-[#0C0C10] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-center gap-8">
          {/* Phone Shell */}
          <div className="w-full max-w-[310px] rounded-[28px] border-2 border-zinc-700 bg-[#09090B] p-3.5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-borderLine text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="font-bold text-white">CastDeck Mobile</span>
              </div>
              <span className="font-mono text-[10px] text-amberSignal bg-amberSignal/10 px-2 py-0.5 rounded-full">
                LAN Sync
              </span>
            </div>

            <div className="rounded-xl bg-slateDeck border border-borderLine p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-emerald-400 font-bold">
                  {isPlaying ? "ON-AIR" : "JEDA"}
                </span>
                <span className="text-zinc-400">
                  {formatClock(elapsed)} / {nowPlaying.duration}
                </span>
              </div>
              <div className="text-sm font-bold text-white leading-snug">
                {nowPlaying.title}
              </div>
              <div className="text-xs text-zinc-400">{nowPlaying.artist}</div>
              <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amberSignal rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="py-2 rounded-lg bg-amberSignal text-carbon font-bold text-xs"
                >
                  {isPlaying ? "Jeda" : "Putar"}
                </button>
                <button
                  type="button"
                  onClick={handleNextTrack}
                  className="py-2 rounded-lg bg-control text-zinc-200 border border-borderLine font-semibold text-xs"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => handleQueue(DEMO_CATALOG[2], true)}
                  className="py-2 rounded-lg bg-control text-zinc-200 border border-borderLine font-semibold text-xs"
                >
                  +Antre
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 pt-1 text-[10px] text-center font-semibold">
              <div className="py-1.5 rounded-lg bg-amberSignal/15 text-amberSignal">
                On-Air
              </div>
              <div className="py-1.5 rounded-lg text-zinc-500">Cari</div>
              <div className="py-1.5 rounded-lg text-zinc-500">Set</div>
              <div className="py-1.5 rounded-lg text-zinc-500">Cue</div>
            </div>
          </div>

          {/* Concise Companion Explanation */}
          <div className="max-w-sm space-y-3 text-left">
            <h3 className="text-lg font-bold text-white">
              Kendalikan siaran dari HP tanpa install aplikasi tambahan
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Aktifkan <strong className="text-zinc-200">Mobile Remote</strong> di Pengaturan CastDeck, lalu scan QR Code dari kamera HP di Wi-Fi studio yang sama.
            </p>
            <ul className="space-y-2 text-xs text-zinc-300">
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amberSignal mt-1.5 shrink-0" />
                <span>Sinkronisasi real-time via WebSocket lokal berlatensi rendah.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amberSignal mt-1.5 shrink-0" />
                <span>Dilindungi PIN 6 digit dengan opsi Mode Produser (kunci tombol transport).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amberSignal mt-1.5 shrink-0" />
                <span>Bisa dipasang ke layar utama HP sebagai PWA mandiri.</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
