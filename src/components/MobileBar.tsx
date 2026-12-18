import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

/** Thumb-reach actions for guests arriving from the Instagram bio: a floating capsule, Reserve in brass. */
export function MobileBar() {
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[0.74rem] text-paper/85 transition-colors active:bg-paper/10";
  return (
    <nav
      aria-label="Quick actions"
      className="hero-fade fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-full border border-brass/30 bg-lacquer/80 p-1 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl md:hidden"
      style={{ ["--d" as string]: "1.4s" }}
    >
      <div className="mx-auto flex max-w-md items-stretch">
        <Link href="/#reserve" className="flex flex-[1.25] flex-col items-center justify-center gap-0.5 rounded-full bg-gradient-to-b from-[#d9b56f] to-brass py-2 text-[0.74rem] font-medium text-night">
          <Icon d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          Reserve
        </Link>
        <Link href="/menu" className={item}>
          <Icon d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8M8 3v8M16 21V3c-2 1-3 4-3 8h3" />
          Menu
        </Link>
        <a href={`tel:${SITE.phoneTel}`} className={item}>
          <Icon d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" />
          Call
        </a>
        <a href={whatsappLink("Hi Afternotes! I'd like to ask about a table.")} className={item} target="_blank" rel="noopener noreferrer">
          <Icon d="M21 12a8 8 0 0 1-11.7 7.1L4 20.500l1.400-5A8 8 0 1 1 21 12Z" />
          WhatsApp
        </a>
      </div>
    </nav>
  );
}
