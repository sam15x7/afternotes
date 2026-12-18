"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Set once the door has played in this tab, so coming back to "/" by a client-side link never replays it. */
let played = false;

/**
 * First visit per session, home page only: the green door swings open onto the film.
 * The head script (layout.tsx) adds html.intro-play / intro-lock before first paint, so there is no flash for
 * returning visitors and nothing at all for people who prefer reduced motion. Click, tap or any key skips it.
 */
export function DoorIntro() {
  const [on, setOn] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    played = true;
    document.documentElement.classList.remove("intro-lock");
    setOn(false);
  }, []);

  // Skipping early: start the hero's entrance now instead of making it wait out the rest of the door.
  const skip = useCallback(() => {
    document.documentElement.style.setProperty("--intro", "0s");
    finish();
  }, [finish]);

  useEffect(() => {
    const root = document.documentElement;
    if (played || !root.classList.contains("intro-play")) {
      setOn(false);
      return;
    }
    root.classList.add("intro-lock");
    try {
      sessionStorage.setItem("an_intro", "1");
    } catch {}
    timer.current = setTimeout(finish, 3000);
    window.addEventListener("keydown", skip, { once: true });
    // The hero's entrance waits on --intro (see globals.css). Once that choreography has finished, let go of the delay
    // so later visits to "/" in this tab are not left waiting for a door that is not coming.
    const settle = setTimeout(() => root.classList.remove("intro-play"), 7000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      clearTimeout(settle);
      window.removeEventListener("keydown", skip);
      root.classList.remove("intro-lock");
      if (played) root.classList.remove("intro-play");
    };
  }, [finish, skip]);

  if (!on) return null;
  return (
    <div id="door-intro" onClick={skip}>
      <div className="door-stage" aria-hidden>
        <div className="door-glow" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="door-leaf door-leaf--l"><img src="/media/img/brand-door.webp" alt="" fetchPriority="high" decoding="async" /></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="door-leaf door-leaf--r"><img src="/media/img/brand-door.webp" alt="" fetchPriority="high" decoding="async" /></div>
      </div>
      <p className="door-caption" aria-hidden>Best things linger long after they&apos;re gone</p>
      <button type="button" className="door-skip" onClick={skip} aria-label="Skip the entrance">
        Skip
      </button>
    </div>
  );
}
