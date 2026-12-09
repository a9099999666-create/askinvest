"use client";

import { useEffect, useRef, useState } from "react";

function shouldSkipVideo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean };
    }
  ).connection;
  return Boolean(connection?.saveData);
}

function filmSrc() {
  return window.matchMedia("(max-width: 768px)").matches
    ? "/brand/thinker-sm.mp4"
    : "/brand/thinker.mp4";
}

export function PhilosopherStage({
  variant = "ambient",
}: {
  variant?: "hero" | "ambient";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (shouldSkipVideo()) return;
    setSrc(filmSrc());
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || !src) return;
    node.muted = true;
    node.play().catch(() => undefined);

    const onVis = () => {
      if (document.hidden) node.pause();
      else node.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [src]);

  const media = src ? (
    <video
      ref={ref}
      className="h-full w-full object-cover object-[center_42%]"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster="/brand/thinker.jpg"
      src={src}
      aria-hidden
    />
  ) : (
    <div
      className="h-full w-full bg-cover bg-[center_42%]"
      style={{ backgroundImage: "url(/brand/thinker.jpg)" }}
      aria-hidden
    />
  );

  if (variant === "hero") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {media}
        <div className="hero-wash" />
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-void">
      {media}
      <div className="ambient-wash" />
    </div>
  );
}
