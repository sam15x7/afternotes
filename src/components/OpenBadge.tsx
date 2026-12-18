"use client";
import { useEffect, useState } from "react";
import { openStatus, type OpenStatus } from "@/lib/time";

/** Live Open/Closed badge on Kolkata time. Server supplies the first value; the client keeps it fresh. */
export function OpenBadge({ initial, className = "" }: { initial: OpenStatus; className?: string }) {
  const [s, setS] = useState(initial);
  useEffect(() => {
    const tick = () => setS(openStatus());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span
      className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-[0.9rem] backdrop-blur-sm ${
        s.open ? "border-amber/50 bg-night/45 text-paper" : "border-paper/25 bg-night/55 text-paper/85"
      } ${className}`}
      role="status"
      aria-live="polite"
    >
      <span className={`h-2 w-2 rounded-full ${s.open ? "live-dot bg-amber shadow-[0_0_10px_2px_rgba(232,185,106,0.7)]" : "bg-paper/45"}`} aria-hidden />
      <span className="font-medium">{s.label}</span>
      <span className="text-paper/65">{s.detail}</span>
    </span>
  );
}
