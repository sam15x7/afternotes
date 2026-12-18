"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";
import { Logo } from "./Logo";
import { onFrame } from "./fx/scroll";

const LEFT = [
  { href: "/menu", label: "Menu" },
  { href: "/#spaces", label: "Rooms" },
  { href: "/#events", label: "Events" },
];
const RIGHT = [
  { href: "/#instagram", label: "Instagram" },
  { href: "/#visit", label: "Visit" },
];
const ALL = [...LEFT, ...RIGHT];

export function Header() {
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const hiddenNow = useRef(false);

  // Quiet by default: the bar tucks away as you read down and returns the moment you scroll back up.
  // --hdr tells sticky bars on inner pages (the menu filters) how much of the header is showing.
  useEffect(() => {
    const root = document.documentElement;
    const off = onFrame(() => {
      const y = window.scrollY;
      const dy = y - last.current;
      setSolid(y > 24);
      let h = hiddenNow.current;
      if (y < 200 || open) h = false;
      else if (dy > 8) h = true;
      else if (dy < -8) h = false;
      if (h !== hiddenNow.current) {
        hiddenNow.current = h;
        setHidden(h);
        root.style.setProperty("--hdr", h ? "0px" : "4.5rem");
      }
      last.current = y;
    });
    return () => {
      off();
      root.style.removeProperty("--hdr");
    };
  }, [open]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const link = "u-link text-[0.97rem] tracking-[0.02em] text-paper/85 hover:text-candle";

  return (
    <header
      className={`hero-fade fixed inset-x-0 top-0 z-50 transition-[transform,background-color,backdrop-filter] duration-500 ease-[var(--ease-door)] ${
        hidden && !open ? "-translate-y-full" : "translate-y-0"
      } ${solid || open ? "bg-lacquer/78 backdrop-blur-xl" : "bg-transparent"}`}
      style={{ ["--d" as string]: "0.1s" }}
    >
      <div className="mx-auto grid h-[4.5rem] max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center px-5 md:px-12">
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {LEFT.map((n) => (
            <Link key={n.href} href={n.href} className={link}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/" aria-label="afternotes, home" onClick={() => setOpen(false)} className="col-start-1 justify-self-start md:col-start-2 md:justify-self-center">
          <Logo height={36} />
        </Link>
        <div className="col-start-3 flex items-center justify-end gap-8">
          <nav aria-label="More" className="hidden items-center gap-8 md:flex">
            {RIGHT.map((n) => (
              <Link key={n.href} href={n.href} className={link}>
                {n.label}
              </Link>
            ))}
          </nav>
          <Link href="/#reserve" className="btn btn-brass !hidden !min-h-10 !px-5 !py-2 md:!inline-flex">
            Reserve a table
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-paper/25 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 top-0 h-px w-5 bg-paper transition-transform duration-300 ${open ? "translate-y-[6px] rotate-45" : ""}`} />
              <span className={`absolute left-0 top-[11px] h-px w-5 bg-paper transition-transform duration-300 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>
      <div className={`brass-rule transition-opacity duration-500 ${solid && !open ? "opacity-60" : "opacity-0"}`} aria-hidden />

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="flex h-[calc(100dvh-4.5rem)] flex-col bg-lacquer px-6 pb-10 pt-4 md:hidden">
          <ul>
            {ALL.map((n, i) => (
              <li key={n.href} className="border-b hairline" style={{ animation: `rise 0.7s var(--ease-door) ${0.05 + i * 0.06}s both` }}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block py-[1.05rem] font-display text-[2.6rem] font-light leading-none">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto space-y-4" style={{ animation: "rise 0.8s var(--ease-door) 0.4s both" }}>
            <Link href="/#reserve" onClick={() => setOpen(false)} className="btn btn-brass w-full">
              Reserve a table
            </Link>
            <p className="text-center text-paper/65">
              <a href={`tel:${SITE.phoneTel}`} className="hover:text-candle">{SITE.phoneDisplay}</a>
              {"  ·  "}
              <a href={whatsappLink("Hi Afternotes!")} target="_blank" rel="noopener noreferrer" className="hover:text-candle">WhatsApp</a>
            </p>
          </div>
        </nav>
      )}
    </header>
  );
}
