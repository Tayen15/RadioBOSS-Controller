<div align="center">

  <img src="assets/logo.png" alt="CastDeck Logo" width="104" />

  # CastDeck

  **Konsol siaran native untuk RadioBOSS.**

  Cari lagu lebih cepat, pratinjau lewat headphone, simpan cache MP3 320kbps otomatis dengan metadata bersih, dan kendalikan studio dari desktop maupun HP.

  <p align="center">
    <a href="https://github.com/Tayen15/RadioBOSS-Controller/releases/latest">
      <img src="https://img.shields.io/github/v/release/Tayen15/RadioBOSS-Controller?style=flat-square&color=f59e0b&label=Release" alt="Latest Release" />
    </a>
    <img src="https://img.shields.io/badge/Platform-Windows%20x64%20%7C%20Linux%20x64-18181b?style=flat-square" alt="Platform" />
    <img src="https://img.shields.io/badge/Core-Rust%20Native-18181b?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/RadioBOSS-v5%20%7C%20v6%20%7C%20v7-18181b?style=flat-square" alt="RadioBOSS" />
  </p>

  <p align="center">
    <a href="https://casterhub.oktaa.my.id/download"><strong>Unduh CastDeck</strong></a> &nbsp;·&nbsp;
    <a href="https://casterhub.oktaa.my.id"><strong>Portal CasterHub</strong></a> &nbsp;·&nbsp;
    <a href="#panduan-setup-radioboss">Panduan Setup</a> &nbsp;·&nbsp;
    <a href="#pengembangan-lokal">Pengembangan</a>
  </p>

  <br />
  <img src="assets/og-github.png" alt="CastDeck & CasterHub Banner" width="760" />

</div>

---

## Fitur Utama

- **Smart Search Multi-Sumber** — Menggabungkan perpustakaan disk lokal, katalog lagu resmi YouTube Music, dan sumber video secara paralel. Lagu dan artis yang sering diputar otomatis naik ke urutan atas.
- **Headphone Preview & Cue Sheet** — Pratinjau lagu sebelum on-air lengkap dengan *seek bar*, naskah intro/outro penyiar, dan lirik lagu.
- **Smart Studio Cache (MP3 320kbps)** — Menyimpan lagu ke disk dengan normalisasi EBU R128 (`-14 LUFS`), tag ID3v2, dan sampul album agar pemutaran berikutnya instan (0ms) dan hemat kuota.
- **Mini Mode Always-on-Top (`Ctrl+M`)** — Panel kontrol ringkas `468×174` yang mengambang di atas RadioBOSS untuk pantau On-Air, transport (`Putar`, `Jeda`, `Next`, `Stop`), dan cari lagu cepat.
- **Mobile Companion WebApp** — Kontrol siaran dari browser HP di jaringan Wi-Fi studio yang sama via QR Code dan PIN 6 digit (termasuk opsi Mode Produser).
- **Integrasi CasterHub** — Sinkronisasi telemetri siaran, tangga lagu radio global, direktori stasiun, dan kotak request pendengar.

---

## Instalasi

Unduh paket rilis terbaru dari halaman [GitHub Releases](https://github.com/Tayen15/RadioBOSS-Controller/releases/latest) atau halaman `/download` di portal CasterHub:

| Platform | Paket |
| --- | --- |
| Windows 10/11 (x64) | `CastDeck-Setup-x64.exe` |
| Ubuntu / Debian (x64) | `CastDeck-Linux-x64.deb` |
| Linux Universal (x64) | `CastDeck-Linux-x64.tar.gz` |

> Pembaruan versi baru berjalan otomatis di latar belakang dan dapat diterapkan melalui tombol **Restart to Update**.

---

## Panduan Setup RadioBOSS

1. Buka **RadioBOSS** → **Settings** (`Ctrl+P`) → tab **View / Network** → **Remote Control API**.
2. Centang **Enable Remote Control**, catat **Port** (default `9000`) dan **Password**.
3. Buka **CastDeck** → **Pengaturan** → **Koneksi RadioBOSS**, masukkan IP, Port, dan Password. Pengaturan tersimpan otomatis.

---

## Struktur Proyek

```text
.
├── native_rust/   # Aplikasi desktop native CastDeck (Rust + egui + Axum + SQLite)
├── caster-hub/    # Portal web CasterHub & halaman unduhan /download (Next.js)
├── installer/     # Skrip Inno Setup Windows (CastDeck-Setup-x64.exe)
├── assets/        # Ikon aplikasi & aset dokumentasi
└── docs/          # Rencana pengembangan & catatan rilis terkurasi
```

---

## Pengembangan Lokal

### Desktop App (`native_rust`)
```powershell
cd native_rust
cargo run
```

Untuk build rilis Windows (`dist/CastDeck.exe`):
```powershell
.\native_rust\build_release.ps1
```

### Portal Web (`caster-hub`)
```bash
cd caster-hub
bun install
bun run dev
```

---

<div align="center">
  <sub>Dibuat oleh <a href="https://hi.oktaa.my.id">oktaa</a> · Lisensi MIT</sub>
</div>
