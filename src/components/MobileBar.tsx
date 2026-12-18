"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

type Tab = "reserve" | "menu";

/** Thumb-reach actions for guests arriving from the Instagram bio. The brass bubble slides to the page you are on, the moment you tap. */
export function MobileBar() {
  const pathname = usePathname();
  const [tapped, setTapped] = useState<Tab | null>(null);
  const active: Tab = tapped ?? (pathname.startsWith("/menu") ? "menu" : "reserve");
  const refs = useRef<Record<Tab, HTMLElement | null>>({ reserve: null, menu: null });
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);

  // Once the new page has arrived the real location decides again.
  useEffect(() => setTapped(null), [pathname]);

  const measure = useCallback(() => {
    const el = refs.current[active];
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
  }, [active]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const item = "relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[0.74rem] transition-colors duration-200 active:bg-paper/10 [touch-action:manipulation]";
  const tone = (t: Tab) => (active === t ? "font-medium text-night" : "text-paper/85");

  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-full border border-brass/30 bg-lacquer/80 p-1 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl md:hidden"
    >
      <div className="relative mx-auto flex max-w-md items-stretch">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-b from-[#d9b56f] to-brass shadow-[0_6px_18px_-6px_rgba(232,185,106,0.6)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)]"
          style={{ width: box?.w ?? 0, transform: `translateX(${box?.x ?? 0}px)`, opacity: box ? 1 : 0 }}
        />
        <Link
          ref={(el) => { refs.current.reserve = el; }}
          href="/#reserve"
          aria-current={active === "reserve" ? "page" : undefined}
          className={`${item} flex-[1.25] ${tone("reserve")}`}
          onClick={(e) => {
            setTapped("reserve");
            const target = document.getElementById("reserve");
            if (pathname === "/" && target) {
              e.preventDefault();
              target.scrollIntoView({ behavior: "instant", block: "start" }); // no long glide down the page
              history.replaceState(null, "", "/#reserve");
              setTapped(null);
            }
          }}
        >
          <Icon d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          Reserve
        </Link>
        <Link
          ref={(el) => { refs.current.menu = el; }}
          href="/menu"
          aria-current={active === "menu" ? "page" : undefined}
          className={`${item} ${tone("menu")}`}
          onClick={() => pathname !== "/menu" && setTapped("menu")}
        >
          <Icon d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8M8 3v8M16 21V3c-2 1-3 4-3 8h3" />
          Menu
        </Link>
        <a href={`tel:${SITE.phoneTel}`} className={`${item} text-paper/85`}>
          <Icon d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" />
          Call
        </a>
        <a href={whatsappLink("Hi Afternotes! I'd like to ask about a table.")} className={`${item} text-paper/85`} target="_blank" rel="noopener noreferrer">
          <Icon d="M21 12a8 8 0 0 1-11.7 7.1L4 20.500l1.400-5A8 8 0 1 1 21 12Z" />
          WhatsApp
        </a>
      </div>
    </nav>
  );
}
