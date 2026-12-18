"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/#spaces", label: "Spaces" },
  { href: "/#instagram", label: "Instagram" },
  { href: "/#events", label: "Events" },
  { href: "/#visit", label: "Visit" },
];

export function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${solid || open ? "bg-night/92 backdrop-blur-md" : "bg-transparent"}`}>
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between px-5 md:px-10">
        <Link href="/" aria-label="afternotes, home" onClick={() => setOpen(false)}>
          <Logo height={34} />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-[0.98rem] md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-paper/80 transition-colors hover:text-amber">
              {n.label}
            </Link>
          ))}
          <Link href="/#reserve" className="btn btn-brass !min-h-10 !px-5 !py-2">
            Reserve a table
          </Link>
        </nav>
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-paper/25 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3 w-5">
            <span className={`absolute left-0 top-0 h-px w-5 bg-paper transition-transform ${open ? "translate-y-[6px] rotate-45" : ""}`} />
            <span className={`absolute left-0 top-[11px] h-px w-5 bg-paper transition-transform ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="h-[calc(100dvh-4.25rem)] bg-night px-6 pb-24 pt-6 md:hidden">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.href} className="border-b hairline">
                <Link href={n.href} onClick={() => setOpen(false)} className="block py-4 font-display text-4xl font-light">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/#reserve" onClick={() => setOpen(false)} className="btn btn-brass mt-8 w-full">
            Reserve a table
          </Link>
        </nav>
      )}
    </header>
  );
}
