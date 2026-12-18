"use client";
import { createElement, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { onFrame, prefersReducedMotion } from "./scroll";

/**
 * Scroll reveal. `door` opens an arched photo like the green door; `rise`/`fade` are for quiet text; `curtain` wipes down.
 * Content stays visible without JavaScript (the hidden state only exists under html.js).
 *
 * `door` and `curtain` hide the element with clip-path, and IntersectionObserver treats a fully clipped element as
 * never intersecting, so those two watch the element's box on the shared scroll loop instead.
 */
export function Reveal({
  as = "div",
  variant = "rise",
  delay = 0,
  className = "",
  children,
}: {
  as?: ElementType;
  variant?: "door" | "rise" | "fade" | "curtain";
  delay?: number;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => void (el.dataset.in = "1");
    if (prefersReducedMotion()) return show();

    if (variant === "door" || variant === "curtain") {
      const off = onFrame(() => {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.top < vh * 0.9 && r.bottom > vh * 0.04) {
          show();
          off();
        }
      });
      return off;
    }

    if (!("IntersectionObserver" in window)) return show();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.in = "1";
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [variant]);
  return createElement(as, { ref, "data-reveal": variant, className, style: { "--rd": `${delay}s` } as CSSProperties }, children);
}
