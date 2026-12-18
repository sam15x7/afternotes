"use client";
import { useEffect, useRef } from "react";
import { onFrame } from "./scroll";

/** A thin brass thread along the top edge that fills as you read down the page. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      onFrame(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        ref.current?.style.setProperty("--p", h > 0 ? String(Math.min(1, window.scrollY / h)) : "0");
      }),
    [],
  );
  return <div ref={ref} className="scroll-progress" aria-hidden />;
}
