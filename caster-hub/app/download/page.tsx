import type { Metadata } from "next";
import Link from "next/link";
import { getLatestRelease } from "@/lib/release";
import { DownloadNavbar } from "./DownloadNavbar";
import { DownloadButtons } from "./DownloadButtons";
import { InteractiveCastDeck } from "./InteractiveCastDeck";

export const metadata: Metadata = {
  title: "CastDeck — Konsol Siaran Native untuk RadioBOSS",
  description:
    "Unduh CastDeck untuk Windows dan Linux. Cari lagu lebih cepat, simpan cache MP3 320kbps otomatis, kontrol dari Mini Mode atau HP via Wi-Fi studio.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "CastDeck",
    title: "CastDeck — Konsol Siaran Native untuk RadioBOSS",
    description:
      "Unduh CastDeck untuk Windows dan Linux. Cari lagu lebih cepat, simpan cache MP3 320kbps otomatis, kontrol dari Mini Mode atau HP via Wi-Fi studio.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CastDeck — Konsol Siaran Native untuk RadioBOSS",
    description:
      "Unduh CastDeck untuk Windows dan Linux. Cari lagu lebih cepat, simpan cache MP3 320kbps otomatis, kontrol dari Mini Mode atau HP via Wi-Fi studio.",
  },
};

export const revalidate = 600;

const CAPABILITIES = [
  {
    title: "Pencarian Cerdas & Belajar Kebiasaan Studio",
    desc: "Menggabungkan perpustakaan disk lokal, katalog lagu resmi YouTube Music, dan pencarian video cadangan. Lagu dan artis yang sering Anda putar otomatis naik ke urutan atas.",
    meta: "Multi-Source Search + Studio Affinity",
  },
  {
    title: "Cache MP3 Lokal 0ms dengan Tag ID3v2",
    desc: "Setiap lagu yang dikirim ke RadioBOSS bisa langsung disimpan sebagai MP3 320kbps lengkap dengan sampul album dan metadata bersih—hemat kuota dan anti putus saat internet melambat.",
    meta: "FFmpeg + Smart Disk Cache",
  },
  {
    title: "Mini Mode Always-on-Top (Ctrl+M)",
    desc: "Kecilkan CastDeck menjadi bilah kontrol ringkas 468×174 piksel yang mengambang di atas RadioBOSS. Pantau waktu siar, tekan Next, atau cari lagu cepat tanpa pindah jendela.",
    meta: "Native Rust · < 45 MB RAM",
  },
  {
    title: "Mobile Companion WebApp via QR Studio",
    desc: "Buka kontrol siaran dari browser HP mana pun di jaringan Wi-Fi studio. Cari lagu, sisipkan antrean, atau baca naskah Cue & Lirik langsung dari genggaman.",
    meta: "LAN WebSocket + PIN 6 Digit",
  },
];

const SETUP_STEPS = [
  {
    step: "01",
    title: "Aktifkan Remote Control API di RadioBOSS",
    desc: "Buka RadioBOSS → Settings → View → Remote Control API. Centang Enable Remote Control, catat nomor Port (default 9000) serta Password Anda.",
  },
  {
    step: "02",
    title: "Install & Hubungkan CastDeck",
    desc: "Jalankan installer CastDeck di komputer studio (atau komputer lain dalam satu LAN). Masukkan IP, Port, dan Password RadioBOSS di menu Pengaturan—semua tersimpan otomatis.",
  },
  {
    step: "03",
    title: "Siap Mengudara & Sinkron ke HP",
    desc: "Cari lagu, pratinjau di headphone sebelum on-air, lalu kirim ke RadioBOSS. Aktifkan tab Mobile Remote di Pengaturan jika ingin memantau siaran dari HP.",
  },
];

export default async function DownloadPage() {
  const release = await getLatestRelease();

  return (
    <div className="min-h-screen flex flex-col bg-carbon text-[#F4F4F6]">
      <DownloadNavbar version={release.version} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-12 text-center space-y-6">
          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.1]">
            Konsol siaran modern untuk{" "}
            <span className="text-amberSignal">RadioBOSS</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-lg text-zinc-400 leading-relaxed">
            Cari lagu dalam hitungan detik, pratinjau lewat headphone, kirim ke antrean RadioBOSS dengan metadata bersih, dan kendalikan studio dari desktop maupun HP.
          </p>

          <div className="pt-2">
            <DownloadButtons release={release} />
          </div>
        </section>

        {/* Interactive Showcase */}
        <section id="demo" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <InteractiveCastDeck />
        </section>

        {/* Capabilities Section */}
        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-borderLine/70">
          <div className="max-w-2xl mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Dirancang khusus untuk ritme bilik siar
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Dibangun dengan Rust native tanpa beban browser—ringan dijalankan berdampingan dengan RadioBOSS sepanjang hari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {CAPABILITIES.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-slateDeck border border-borderLine p-6 flex flex-col justify-between space-y-4 hover:border-zinc-700 transition-colors"
              >
                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="pt-2 border-t border-borderLine/70 font-mono text-[11px] text-amberSignal">
                  {item.meta}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Setup Guide */}
        <section id="panduan" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-borderLine/70">
          <div className="max-w-2xl mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Siap dipakai dalam tiga langkah
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Tidak perlu konfigurasi server rumit. Cukup hubungkan ke Remote Control API bawaan RadioBOSS.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {SETUP_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl bg-slateDeck/80 border border-borderLine p-6 space-y-3"
              >
                <div className="font-mono text-sm font-bold text-amberSignal">
                  Langkah {s.step}
                </div>
                <h3 className="text-base font-bold text-white">{s.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Ecosystem CTA to CasterHub */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="rounded-2xl bg-slateDeck border border-borderLine p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Terhubung langsung dengan jaringan CasterHub
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Pantau tangga lagu radio global, direktori stasiun yang sedang mengudara, serta kotak request pendengar secara real-time di CasterHub.
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 bg-amberSignal hover:bg-amberHover text-carbon font-bold text-sm px-5 py-3 rounded-xl transition-colors shrink-0"
            >
              <span>Jelajahi CasterHub</span>
              <svg
                width="16"
                height="16"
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
      </main>

      {/* Dedicated CastDeck Product Footer */}
      <footer className="border-t border-borderLine bg-slateDeck/40 py-6 px-4 sm:px-6 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-zinc-300">CastDeck</span>
            <span>·</span>
            <span className="font-mono">v{release.version}</span>
            <span>·</span>
            <Link href="/" className="text-zinc-400 hover:text-amberSignal transition-colors">
              CasterHub Network
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-300 transition-colors"
            >
              Catatan Rilis
            </a>
            <span>·</span>
            <a
              href="https://hi.oktaa.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amberSignal hover:text-amberHover font-medium transition-colors"
            >
              © {new Date().getFullYear()} oktaamyid
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
