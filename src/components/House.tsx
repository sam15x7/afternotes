"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "./Photo";
import { clamp, onFrame } from "./fx/scroll";

const ROOMS = [
  { img: "space-fascia", name: "The Fascia", note: "It glows from far down the road, so you find us easily.", pos: "50% 40%" },
  { img: "space-lobby", name: "The Lobby", note: "Green plaster, arched glass, the first deep breath.", pos: "50% 55%" },
  { img: "space-lounge", name: "The Lounge", note: "Long breakfasts and slow lunches under the sign.", pos: "50% 55%" },
  { img: "space-hall", name: "The Hall", note: "The social seating, under a wall of line-drawn faces.", pos: "50% 60%" },
  { img: "space-studio", name: "The Studio", note: "Teppanyaki dine-in and the chef's counter.", pos: "50% 60%" },
  { img: "space-corner", name: "The Conversation Corner", note: "Pick up a book or a board game and stay a while.", pos: "50% 55%" },
];

/**
 * Walk through the house. On desktop the section pins and the rooms glide past as you scroll;
 * on phones (and with reduced motion) it is a plain swipeable row.
 */
export function House() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const sec = section.current;
    const tr = track.current;
    if (!sec || !tr) return;
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const panels = Array.from(tr.querySelectorAll<HTMLElement>("[data-room]"));
    const shifts = panels.map((p) => p.querySelector<HTMLElement>("[data-shift]"));
    let travel = 0;
    let idx = 0;

    const reset = () => {
      sec.style.removeProperty("--walk-h");
      tr.style.transform = "";
      shifts.forEach((s) => s && (s.style.transform = ""));
    };
    const measure = () => {
      if (!mq.matches) return reset();
      travel = Math.max(0, tr.scrollWidth - window.innerWidth);
      sec.style.setProperty("--walk-h", `${Math.round(window.innerHeight + travel)}px`);
    };
    const update = () => {
      if (!mq.matches) return;
      const r = sec.getBoundingClientRect();
      const max = Math.max(1, sec.offsetHeight - window.innerHeight);
      const p = clamp(-r.top / max);
      const x = p * travel;
      tr.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
      const vw = window.innerWidth;
      let best = 0;
      let bestD = Infinity;
      panels.forEach((el, i) => {
        const cx = el.offsetLeft - x + el.offsetWidth / 2;
        const d = Math.abs(cx - vw / 2);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
        const s = shifts[i];
        if (s) s.style.transform = `translate3d(${((vw / 2 - cx) * 0.1).toFixed(1)}px,0,0)`;
      });
      if (best !== idx) {
        idx = best;
        setCurrent(best);
      }
    };

    measure();
    const off = onFrame(update);
    const onChange = () => {
      measure();
      update();
    };
    mq.addEventListener("change", onChange);
    window.addEventListener("resize", onChange);
    const imgs = Array.from(tr.querySelectorAll("img"));
    imgs.forEach((im) => im.addEventListener("load", onChange, { once: true }));
    return () => {
      off();
      mq.removeEventListener("change", onChange);
      window.removeEventListener("resize", onChange);
      reset();
    };
  }, []);

  const heading = (
    <>
      <h2 className="display-lg">Rooms of afternotes</h2>
      <p className="prose-soft mt-5 text-lg text-paper/75">
        Come in from the glow of the street, through the green lobby, and find a room for the hours ahead.
      </p>
    </>
  );

  return (
    <section ref={section} id="spaces" aria-labelledby="rooms-title" className="walk relative bg-night">
      <div className="walk-stick">
        <div className="px-5 pb-8 pt-20 md:hidden" id="rooms-title-m">
          {heading}
        </div>

        <div ref={track} className="walk-track no-scrollbar pb-10 md:pb-0">
          <div className="hidden w-[min(30vw,28rem)] shrink-0 self-center md:block">
            <div id="rooms-title" className="sr-only">Rooms of afternotes</div>
            {heading}
            <p className="mt-10 flex items-center gap-3 text-sm text-paper/55" aria-hidden>
              <span className="inline-block h-px w-12 bg-brass/70" />
              Keep scrolling to walk through
            </p>
          </div>

          {ROOMS.map((r, i) => (
            <figure key={r.name} data-room className="walk-panel group relative w-[74vw] max-w-[22rem] shrink-0 md:w-[min(28vw,30rem,calc(50svh*0.75))] md:max-w-none">
              <div className="arch relative aspect-[3/4] border border-brass/35 bg-lacquer">
                <div data-shift className="absolute inset-y-0 -inset-x-[12%] will-change-transform">
                  <Photo name={r.img} alt={`${r.name} at afternotes`} sizes="(min-width: 768px) 32vw, 74vw" position={r.pos} className="transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]" />
                </div>
              </div>
              <figcaption className="mt-5">
                <p className="font-display text-[1.9rem] font-light leading-tight">{r.name}</p>
                <p className="mt-1 max-w-[22rem] text-paper/65">{r.note}</p>
              </figcaption>
              <span className="sr-only">{`Room ${i + 1} of ${ROOMS.length}`}</span>
            </figure>
          ))}

          <div className="hidden w-[min(26vw,24rem)] shrink-0 self-center pr-[6vw] md:block">
            <p className="font-display text-4xl font-light leading-tight">Found your corner?</p>
            <Link href="/#sit" className="btn btn-brass mt-7">
              Choose where to sit
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden items-end justify-between px-[8vw] pb-8 md:flex" aria-hidden>
          <p className="font-display text-xl italic text-candle/90">{ROOMS[current].name}</p>
          <div className="h-px w-[28vw] bg-paper/15">
            <div ref={bar} className="h-px origin-left bg-brass" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
