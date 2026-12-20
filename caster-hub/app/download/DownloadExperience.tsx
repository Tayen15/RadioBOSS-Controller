"use client";

import { useEffect, useRef, useState } from "react";
import type { ReleaseEntry, ReleaseNoteItem } from "@/lib/release";

interface FeatureItem {
  id: string;
  num: string;
  title: string;
  summary: string;
  detail: string;
  metric: string;
}

const FEATURES: FeatureItem[] = [
  {
    id: "search",
    num: "01",
    title: "Pencarian Cerdas Multi-Sumber",
    summary: "Menggabungkan perpustakaan disk lokal, katalog lagu resmi YouTube Music, dan sumber video secara paralel.",
    detail:
      "Semakin sering sebuah lagu atau artis diputar di studio Anda, semakin tinggi prioritasnya saat dicari ulang—tanpa harus copy-paste link manual.",
    metric: "Disk Lokal + YTMusic + Studio Affinity",
  },
  {
    id: "cache",
    num: "02",
    title: "Cache Audio Lokal Instan",
    summary: "Lagu yang dikirim ke RadioBOSS otomatis disimpan ke disk dengan metadata bersih dan sampul album.",
    detail:
      "Pemutaran ulang berjalan instan (0ms) tanpa bergantung pada kecepatan internet studio, lengkap dengan kontrol kuota otomatis.",
    metric: "Auto-Cleanup · Tag ID3v2 · 0ms Replay",
  },
  {
    id: "mini",
    num: "03",
    title: "Mini Mode Always-on-Top",
    summary: "Tekan Ctrl+M untuk meringkas CastDeck menjadi bilah kontrol ramping yang mengambang di atas RadioBOSS.",
    detail:
      "Pantau status On-Air, waktu putar, tekan Putar/Jeda/Next, atau cari lagu cepat tanpa berpindah jendela.",
    metric: "Ctrl+M · 468×174px · Ringan",
  },
  {
    id: "mobile",
    num: "04",
    title: "Mobile Companion via Wi-Fi",
    summary: "Kendalikan siaran dari browser HP mana pun di jaringan lokal studio cukup dengan scan QR Code.",
    detail:
      "Dilengkapi PIN 6 digit dan opsi Mode Produser agar kru bisa mencari lagu, menyisipkan antrean, atau membaca Cue & Lirik dari genggaman.",
    metric: "LAN WebSocket · QR Pairing · Mode Produser",
  },
];

interface SetupStep {
  num: string;
  title: string;
  desc: string;
  hintLabel: string;
  hintValue: string;
}

const SETUP_STEPS: SetupStep[] = [
  {
    num: "01",
    title: "Aktifkan Remote Control API di RadioBOSS",
    desc: "Buka RadioBOSS → Settings → View → Remote Control API. Centang Enable Remote Control, lalu catat Port dan Password Anda.",
    hintLabel: "Port default RadioBOSS",
    hintValue: "9000",
  },
  {
    num: "02",
    title: "Install & Sambungkan CastDeck",
    desc: "Jalankan installer CastDeck di komputer studio (atau PC lain dalam satu LAN). Masukkan IP, Port, dan Password di menu Pengaturan—semua tersimpan otomatis.",
    hintLabel: "Contoh alamat lokal",
    hintValue: "http://127.0.0.1:9000",
  },
  {
    num: "03",
    title: "Siap Mengudara & Pairing HP",
    desc: "Cari lagu, pratinjau lewat headphone sebelum on-air, lalu kirim ke antrean RadioBOSS. Buka tab Mobile Remote jika ingin kontrol lewat HP.",
    hintLabel: "Pintasan Mini Mode",
    hintValue: "Ctrl + M",
  },
];

function formatDateId(iso: string | null): string {
  if (!iso) return "Rilis terbaru";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Rilis terbaru";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function tagStyle(tag: ReleaseNoteItem["tag"]): string {
  switch (tag) {
    case "NEW":
      return "text-amberSignal bg-amberSignal/10 border-amberSignal/30";
    case "FIX":
      return "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
    case "PERF":
      return "text-cyan-400 bg-cyan-500/10 border-cyan-500/30";
    default:
      return "text-zinc-300 bg-surfaceControl border-borderLine";
  }
}

function FeatureStage({ activeId }: { activeId: string }) {
  if (activeId === "search") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 border-b border-borderLine/70 pb-3">
          <span>Cari Lagu · Studio Ranker</span>
          <span className="text-amberSignal">0.18s</span>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-carbon border border-amberSignal/40 text-sm text-white flex items-center justify-between">
          <span>secret door arctic monkeys</span>
          <span className="text-[11px] font-mono text-zinc-500">Enter</span>
        </div>
        <div className="divide-y divide-borderLine/60">
          {[
            { title: "Secret Door", artist: "Arctic Monkeys · Humbug", badge: "DISK", score: "99%" },
            { title: "Cornerstone", artist: "Arctic Monkeys · Humbug", badge: "RESMI", score: "91%" },
            { title: "Crying Lightning", artist: "Arctic Monkeys · Humbug", badge: "RESMI", score: "86%" },
          ].map((row, idx) => (
            <div key={row.title} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className={`text-sm font-semibold truncate ${idx === 0 ? "text-amberSignal" : "text-white"}`}>
                  {row.title}
                </div>
                <div className="text-xs text-zinc-500 truncate">{row.artist}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                <span className="text-zinc-500">{row.score}</span>
                <span
                  className={`px-2 py-0.5 rounded border ${
                    row.badge === "DISK"
                      ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                      : "text-zinc-300 border-borderLine bg-surfaceControl"
                  }`}
                >
                  {row.badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeId === "cache") {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 border-b border-borderLine/70 pb-3">
          <span>Smart Disk Cache</span>
          <span className="text-emerald-400">Siap Putar 0ms</span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-300 font-semibold">Penyimpanan Terpakai</span>
            <span className="font-mono text-amberSignal">1.42 GB / 2.00 GB</span>
          </div>
          <div className="h-2 rounded-full bg-carbon border border-borderLine overflow-hidden">
            <div className="h-full w-[71%] rounded-full bg-amberSignal transition-all duration-500" />
          </div>
        </div>
        <div className="divide-y divide-borderLine/60 text-xs">
          {[
            { k: "Metadata ID3v2", v: "Judul, Artis, Album & Tahun" },
            { k: "Sampul Album", v: "Tersimpan otomatis" },
            { k: "Auto-Cleanup", v: "Hapus lagu paling jarang diputar" },
          ].map((item) => (
            <div key={item.k} className="py-3 flex items-center justify-between gap-3">
              <span className="text-zinc-400">{item.k}</span>
              <span className="font-mono text-zinc-200">{item.v}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeId === "mini") {
    return (
      <div className="space-y-5 py-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 border-b border-borderLine/70 pb-3">
          <span>Always-on-Top Floating Bar</span>
          <span className="text-amberSignal">Ctrl + M</span>
        </div>
        <div className="rounded-xl bg-carbon border border-borderLine p-4 shadow-2xl shadow-black/50 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ON AIR</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-400">02:14 / 03:54</span>
          </div>
          <div className="truncate">
            <div className="text-sm font-bold text-white truncate">Sialan</div>
            <div className="text-xs text-zinc-400 truncate">Adrian Khalif, Juicy Luicy</div>
          </div>
          <div className="h-1.5 rounded-full bg-surfaceControl overflow-hidden">
            <div className="h-full w-[58%] bg-amberSignal rounded-full" />
          </div>
          <div className="flex items-center gap-2 pt-1 text-[11px] font-semibold">
            <span className="px-3 py-1 rounded-md bg-amberSignal text-carbon">Putar</span>
            <span className="px-3 py-1 rounded-md bg-surfaceControl text-zinc-300 border border-borderLine">Jeda</span>
            <span className="px-3 py-1 rounded-md bg-surfaceControl text-zinc-300 border border-borderLine">Next</span>
            <span className="ml-auto px-3 py-1 rounded-md bg-red-500/15 text-red-400 border border-red-500/30">Stop</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 border-b border-borderLine/70 pb-3">
        <span>Mobile Companion · LAN</span>
        <span className="text-emerald-400">Terhubung</span>
      </div>
      <div className="mx-auto max-w-[260px] rounded-[26px] border border-zinc-700/80 bg-carbon p-4 space-y-3 shadow-2xl shadow-black/50">
        <div className="w-12 h-1 rounded-full bg-zinc-800 mx-auto" />
        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="text-white font-bold">CastDeck Mobile</span>
          <span className="text-emerald-400">LIVE</span>
        </div>
        <div className="border-y border-borderLine/80 py-2.5 space-y-1">
          <div className="text-xs font-bold text-white truncate">Lampu Kuning</div>
          <div className="text-[11px] text-zinc-500 truncate">Juicy Luicy · Nonfiksi</div>
        </div>
        <div className="flex justify-between gap-2 text-[10px] font-mono text-zinc-400">
          <span className="text-amberSignal">On-Air</span>
          <span>Cari</span>
          <span>Antrean</span>
          <span>Cue</span>
        </div>
      </div>
    </div>
  );
}

interface DownloadExperienceProps {
  releases: ReleaseEntry[];
  latestReleaseUrl: string;
}

export function DownloadExperience({ releases, latestReleaseUrl }: DownloadExperienceProps) {
  const [activeFeature, setActiveFeature] = useState<string>("search");
  const [activeStep, setActiveStep] = useState<number>(0);
  const [timelineProgress, setTimelineProgress] = useState<number>(0.15);
  const [expandedTag, setExpandedTag] = useState<string>(releases[0]?.tagName || "");
  const [copiedHint, setCopiedHint] = useState<string | null>(null);

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const revealRefs = useRef<Array<HTMLElement | null>>([]);

  // Scroll-linked timeline progress + active step detection
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const el = timelineRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = vh * 0.72;
        const raw = (start - rect.top) / Math.max(1, rect.height * 0.85);
        const clamped = Math.min(1, Math.max(0.08, raw));
        setTimelineProgress(prefersReduced ? 1 : clamped);

        let currentIdx = 0;
        stepRefs.current.forEach((stepEl, idx) => {
          if (!stepEl) return;
          if (stepEl.getBoundingClientRect().top <= vh * 0.58) {
            currentIdx = idx;
          }
        });
        setActiveStep(currentIdx);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Scroll reveal observer for clean entrance choreography
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    revealRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleCopyHint = (val: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedHint(val);
    setTimeout(() => setCopiedHint(null), 1600);
  };

  return (
    <>
      {/* 1. Interactive Open-List Features (Zero Card Grid) */}
      <section
        id="fitur"
        ref={(el) => {
          revealRefs.current[0] = el;
        }}
        className="reveal-section max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-borderLine/70"
      >
        <div className="max-w-2xl mb-12 space-y-2">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Dirancang untuk ritme bilik siar
          </h2>
          <p className="text-sm sm:text-base text-zinc-400">
            Pilih kemampuan di bawah untuk melihat cara kerjanya langsung tanpa keluar dari halaman.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Open Editorial Interactive List */}
          <div className="lg:col-span-7 divide-y divide-borderLine/80 border-y border-borderLine/80">
            {FEATURES.map((f) => {
              const isActive = activeFeature === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFeature(f.id)}
                  onMouseEnter={() => setActiveFeature(f.id)}
                  className={`relative w-full text-left py-6 pl-5 pr-2 transition-colors duration-200 group ${
                    isActive ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {/* Animated left accent rail */}
                  <span
                    className={`absolute left-0 top-5 bottom-5 w-[2.5px] rounded-full transition-all duration-300 ${
                      isActive ? "bg-amberSignal opacity-100 scale-y-100" : "bg-zinc-700 opacity-0 scale-y-50"
                    }`}
                  />

                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span
                        className={`font-mono text-xs shrink-0 transition-colors ${
                          isActive ? "text-amberSignal font-bold" : "text-zinc-600"
                        }`}
                      >
                        {f.num}
                      </span>
                      <h3 className="text-base sm:text-xl font-bold tracking-tight">
                        {f.title}
                      </h3>
                    </div>
                    <span
                      className={`font-mono text-xs shrink-0 transition-transform duration-200 ${
                        isActive ? "text-amberSignal translate-x-0" : "text-zinc-600 -translate-x-1"
                      }`}
                    >
                      &rarr;
                    </span>
                  </div>

                  <p className="mt-2 pl-8 text-sm text-zinc-400 leading-relaxed max-w-xl">
                    {f.summary}
                  </p>

                  <div
                    className={`pl-8 overflow-hidden transition-all duration-300 ease-out ${
                      isActive ? "max-h-32 opacity-100 mt-3" : "max-h-0 opacity-0 mt-0"
                    }`}
                  >
                    <p className="text-xs sm:text-sm text-zinc-300/90 leading-relaxed">
                      {f.detail}
                    </p>
                    <div className="mt-2.5 font-mono text-[11px] text-amberSignal">
                      {f.metric}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Sticky Live Visual Stage */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-slateDeck/80 border border-borderLine/90 p-5 sm:p-6 min-h-[290px] flex flex-col justify-center">
              <div key={activeFeature} className="stage-swap">
                <FeatureStage activeId={activeFeature} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Scroll-Linked Setup Timeline (Zero Card Grid) */}
      <section
        id="panduan"
        ref={(el) => {
          revealRefs.current[1] = el;
        }}
        className="reveal-section max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-borderLine/70"
      >
        <div className="max-w-2xl mb-14 space-y-2">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Siap mengudara dalam tiga langkah
          </h2>
          <p className="text-sm sm:text-base text-zinc-400">
            Gulir ke bawah untuk mengikuti alur koneksi langsung ke RadioBOSS.
          </p>
        </div>

        <div ref={timelineRef} className="relative pl-10 sm:pl-14 max-w-3xl">
          {/* Background vertical rail */}
          <div className="absolute left-[13px] sm:left-[17px] top-2 bottom-2 w-[2px] bg-borderLine" />
          {/* Scroll-drawn amber progress rail */}
          <div
            style={{ transform: `scaleY(${timelineProgress})` }}
            className="absolute left-[13px] sm:left-[17px] top-2 bottom-2 w-[2px] bg-amberSignal origin-top transition-transform duration-150 ease-out"
          />

          <div className="space-y-12 sm:space-y-16">
            {SETUP_STEPS.map((s, idx) => {
              const reached = idx <= activeStep;
              return (
                <div
                  key={s.num}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveStep(idx)}
                  className="relative cursor-pointer group"
                >
                  {/* Step Node */}
                  <span
                    className={`absolute -left-10 sm:-left-14 top-1 h-7 w-7 sm:h-9 sm:w-9 rounded-full flex items-center justify-center font-mono text-xs font-bold border transition-all duration-300 ${
                      reached
                        ? "bg-amberSignal text-carbon border-amberSignal shadow-lg shadow-amberSignal/20"
                        : "bg-carbon text-zinc-500 border-borderLine"
                    }`}
                  >
                    {s.num}
                  </span>

                  <div className="space-y-2.5 pb-6 border-b border-borderLine/50">
                    <h3
                      className={`text-lg sm:text-2xl font-bold tracking-tight transition-colors ${
                        reached ? "text-white" : "text-zinc-400 group-hover:text-zinc-200"
                      }`}
                    >
                      {s.title}
                    </h3>
                    <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl">
                      {s.desc}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-mono">
                      <span className="text-zinc-500">{s.hintLabel}:</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyHint(s.hintValue);
                        }}
                        className="px-2.5 py-1 rounded-md bg-slateDeck border border-borderLine hover:border-amberSignal/50 text-amberSignal transition-colors"
                      >
                        {copiedHint === s.hintValue ? "Tersalin!" : s.hintValue}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. What's New / Interactive Release Changelog */}
      <section
        id="whats-new"
        ref={(el) => {
          revealRefs.current[2] = el;
        }}
        className="reveal-section max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-borderLine/70"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              What&apos;s New
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Catatan pembaruan terbaru CastDeck langsung dari rilis produksi.
            </p>
          </div>
          <a
            href={latestReleaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-amberSignal hover:text-amberHover transition-colors inline-flex items-center gap-1.5"
          >
            <span>Lihat semua rilis di GitHub</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>

        <div className="divide-y divide-borderLine/80 border-y border-borderLine/80">
          {releases.map((rel, idx) => {
            const isOpen = expandedTag === rel.tagName;
            return (
              <div key={rel.tagName} className="py-6">
                <button
                  type="button"
                  onClick={() => setExpandedTag(isOpen ? "" : rel.tagName)}
                  className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base sm:text-lg font-bold text-white group-hover:text-amberSignal transition-colors">
                      {rel.tagName}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amberSignal/15 text-amberSignal border border-amberSignal/30">
                        Terbaru
                      </span>
                    )}
                    <span className="text-xs font-mono text-zinc-500">
                      {formatDateId(rel.publishedAt)}
                    </span>
                  </div>

                  <span className="text-xs font-mono text-zinc-500 group-hover:text-zinc-300 transition-colors">
                    {rel.items.length} perubahan · {isOpen ? "Tutup −" : "Lihat +"}
                  </span>
                </button>

                <div
                  className={`overflow-hidden transition-all duration-300 ease-out ${
                    isOpen ? "max-h-[2000px] opacity-100 mt-5" : "max-h-0 opacity-0 mt-0"
                  }`}
                >
                  <ul className="space-y-4 pl-0 sm:pl-2">
                    {rel.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm leading-relaxed">
                        <span
                          className={`mt-0.5 shrink-0 font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${tagStyle(
                            item.tag
                          )}`}
                        >
                          {item.tag}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          {item.title ? (
                            <>
                              <div className="font-semibold text-white">{item.title}</div>
                              <p className="text-zinc-400 text-[13px] leading-relaxed">{item.text}</p>
                            </>
                          ) : (
                            <span className="text-zinc-300">{item.text}</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
