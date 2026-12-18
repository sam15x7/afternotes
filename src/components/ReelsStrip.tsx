"use client";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "./fx/Reveal";

const REELS = [
  { id: "plates", title: "From the pass" },
  { id: "plating", title: "Plated" },
  { id: "zero-proof", title: "Zero-proof hour" },
  { id: "great-food", title: "Great food" },
  { id: "coffee-sips", title: "Coffee & sips" },
];

function Reel({ id, title }: { id: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = ref.current;
    if (!v) return;
    // Play while mostly on screen, pause otherwise: saves battery and data on phones.
    const io = new IntersectionObserver(
      ([e]) => {
        if (reduce.current) return;
        if (e.isIntersecting && e.intersectionRatio > 0.6) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: [0, 0.6, 1] },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <li className="w-[62vw] max-w-[19rem] shrink-0 snap-start">
      <button
        type="button"
        className="relative block aspect-[9/16] w-full overflow-hidden rounded-[1.5rem] border border-brass/25 bg-door transition-transform duration-700 ease-out hover:-translate-y-1.5"
        onClick={() => {
          const v = ref.current;
          if (!v) return;
          if (v.paused) void v.play();
          else v.pause();
        }}
        aria-label={`${playing ? "Pause" : "Play"} reel: ${title}`}
      >
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          src={`/media/video/reel-${id}.mp4`}
          poster={`/media/img/reel-${id}.webp`}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        {!playing && (
          <span className="absolute inset-0 grid place-items-center bg-night/25">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-paper/90 text-night">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
            </span>
          </span>
        )}
      </button>
      <p className="mt-4 font-display text-2xl font-light">{title}</p>
    </li>
  );
}

export function ReelsStrip() {
  return (
    <section aria-labelledby="reels-title" className="bg-night py-28 md:py-36">
      <Reveal variant="fade" className="mx-auto max-w-[90rem] px-5 md:px-12">
        <h2 id="reels-title" className="display-lg max-w-2xl">Behind the pass</h2>
        <p className="prose-soft mt-5 text-lg text-paper/70">Short films from the kitchen, the bar and the floor. Tap to play.</p>
      </Reveal>
      <ul className="no-scrollbar mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 md:scroll-px-[max(3rem,calc((100vw-90rem)/2+3rem))] md:gap-7 md:px-[max(3rem,calc((100vw-90rem)/2+3rem))]">
        {REELS.map((r) => (
          <Reel key={r.id} {...r} />
        ))}
      </ul>
    </section>
  );
}
