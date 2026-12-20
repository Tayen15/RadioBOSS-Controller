import { Navbar } from "@/app/components/Navbar";
import { Footer } from "@/app/components/Footer";

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col justify-between font-sans">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6 animate-pulse">
        <div className="space-y-2 pb-4 border-b border-borderLine">
          <div className="h-6 w-52 rounded-lg bg-slateDeck" />
          <div className="h-3.5 w-80 max-w-full rounded bg-slateDeck/80" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slateDeck border border-borderLine p-4 space-y-2.5"
            >
              <div className="h-3 w-24 rounded bg-surfaceControl" />
              <div className="h-6 w-28 rounded bg-surfaceControl" />
            </div>
          ))}
        </div>

        <div className="h-52 rounded-2xl bg-slateDeck border border-borderLine p-5 space-y-4">
          <div className="h-4 w-44 rounded bg-surfaceControl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-carbon border border-borderLine" />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
