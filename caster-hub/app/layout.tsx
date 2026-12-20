import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://casterhub.oktaa.my.id"),
  title: "CasterHub by CastDeck — Jaringan Siaran & Tangga Lagu Radio",
  description:
    "Pantau tangga lagu radio global, direktori stasiun aktif, statistik jam siar, dan unduh CastDeck untuk RadioBOSS.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "CasterHub by CastDeck",
    title: "CasterHub by CastDeck — Jaringan Siaran & Tangga Lagu Radio",
    description:
      "Pantau tangga lagu radio global, direktori stasiun aktif, statistik jam siar, dan unduh CastDeck untuk RadioBOSS.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CasterHub by CastDeck — Jaringan Siaran & Tangga Lagu Radio",
    description:
      "Pantau tangga lagu radio global, direktori stasiun aktif, statistik jam siar, dan unduh CastDeck untuk RadioBOSS.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-carbon text-[#F4F4F6] min-h-screen antialiased selection:bg-amberSignal selection:text-carbon font-sans">
        {children}
      </body>
    </html>
  );
}
