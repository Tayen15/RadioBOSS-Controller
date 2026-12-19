"use client";

import { useState } from "react";
import Image from "next/image";

interface TrackThumbProps {
  src?: string;
  alt: string;
  size?: number;
  fill?: boolean;
  className?: string;
}

export function TrackThumb({
  src,
  alt,
  size = 48,
  fill = false,
  className = "",
}: TrackThumbProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-control to-carbon text-zinc-600 ${className}`}
        style={fill ? undefined : { width: size, height: size }}
        aria-hidden="true"
      >
        <svg
          width={fill ? 34 : Math.max(18, Math.round(size * 0.42))}
          height={fill ? 34 : Math.max(18, Math.round(size * 0.42))}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      </div>
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
        className={`object-cover ${className}`}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      className={`object-cover ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
