"use client";

import { useState } from "react";

export function ShareStationButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="bg-surfaceControl hover:bg-zinc-700 text-zinc-300 hover:text-white border border-borderLine px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 text-xs font-mono"
    >
      <span>{copied ? "Tautan Tersalin" : "Bagikan Studio"}</span>
    </button>
  );
}
