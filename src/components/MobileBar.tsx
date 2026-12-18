import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

/** Thumb-reach actions for guests arriving from the Instagram bio. */
export function MobileBar() {
  const item = "flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[0.78rem] text-paper/90 active:bg-paper/5";
  return (
    <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-30 border-t hairline bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-md">
        <Link href="/#reserve" className={`${item} !text-amber`}>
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
