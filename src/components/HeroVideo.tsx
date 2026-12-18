"use client";
import { useEffect, useRef } from "react";

/** Muted looping hero reel. Falls back to the poster for reduced-motion and data-saver users. */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saver) {
      v.pause();
      v.removeAttribute("autoplay");
      v.preload = "none";
      return;
    }
    v.play().catch(() => {});
  }, []);
  return (
    <video
      ref={ref}
      className="absolute inset-0 h-full w-full object-cover"
      poster="/media/img/hero-poster-lg.webp"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="A short film of the afternotes kitchen, bar and dining room"
    >
      <source src="/media/video/hero.mp4" type="video/mp4" />
    </video>
  );
}
