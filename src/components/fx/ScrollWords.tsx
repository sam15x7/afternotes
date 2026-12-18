"use client";
import { Fragment, useEffect, useRef } from "react";
import { clamp, onFrame, prefersReducedMotion } from "./scroll";

/** A sentence that lights up word by word as it passes through the middle of the screen. */
export function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>("[data-w]"));
    if (prefersReducedMotion()) {
      spans.forEach((s) => (s.style.opacity = "1"));
      return;
    }
    return onFrame(() => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = clamp((vh * 0.88 - r.top) / (vh * 0.88 - vh * 0.34 + r.height * 0.55));
      const n = spans.length;
      spans.forEach((s, i) => {
        const t = clamp((p * (n + 5) - i) / 5);
        s.style.opacity = String(0.16 + 0.84 * t);
      });
    });
  }, []);
  return (
    <p ref={ref} className={`sw ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span data-w>{w}</span>{" "}
          </Fragment>
        ))}
      </span>
    </p>
  );
}
