"use client";
import { useEffect } from "react";
import { clamp, onFrame, prefersReducedMotion } from "./scroll";

/** Publishes how far the hero has scrolled away as --hp (0 to 1) on the hero section; CSS does the rest. */
export function HeroScroll({ targetId }: { targetId: string }) {
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el || prefersReducedMotion()) return;
    return onFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--hp", String(clamp(-r.top / Math.max(1, r.height * 0.9))));
    });
  }, [targetId]);
  return null;
}
