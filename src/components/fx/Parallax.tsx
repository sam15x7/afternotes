"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { onFrame, prefersReducedMotion } from "./scroll";

/** Moves its children a little against the scroll. Give it `absolute inset-[-9%]` inside an overflow-hidden frame. */
export function Parallax({ speed = 0.08, className = "", style, children }: { speed?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || prefersReducedMotion()) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => void (visible = e.isIntersecting), { rootMargin: "25% 0px" });
    io.observe(host);
    const off = onFrame(() => {
      if (!visible) return;
      const r = host.getBoundingClientRect();
      const delta = r.top + r.height / 2 - window.innerHeight / 2;
      el.style.transform = `translate3d(0, ${(-delta * speed).toFixed(1)}px, 0)`;
    });
    return () => {
      io.disconnect();
      off();
    };
  }, [speed]);
  return (
    <div ref={ref} className={className} style={{ willChange: "transform", ...style }}>
      {children}
    </div>
  );
}
