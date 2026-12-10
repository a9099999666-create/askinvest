"use client";

import { useEffect, useRef } from "react";
import { BRAND_BG_SRC, BRAND_MARK_SRC } from "@/lib/brand";

export function GoldStage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (motion.matches) {
        video.pause();
        return;
      }
      video.muted = true;
      void video.play().catch(() => undefined);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  return (
    <div
      className="gold-stage pointer-events-none fixed inset-0 z-0 overflow-hidden bg-void"
      aria-hidden
    >
      <video
        ref={videoRef}
        className="gold-bg-video"
        src={BRAND_BG_SRC}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
      />
      <div className="gold-veil" />
      <div className="gold-dust" />
      <div className="gold-ring" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND_MARK_SRC} alt="" className="gold-mark-watermark" />
    </div>
  );
}
