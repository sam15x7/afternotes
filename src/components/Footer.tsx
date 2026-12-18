import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer id="visit" className="bg-night pb-28 pt-20 md:pb-16">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-[1.3fr_1fr_1fr] md:px-10">
        <div>
          <Logo height={56} />
          <p className="display-md mt-8 max-w-md font-light italic text-paper/90">{SITE.tagline}</p>
          <p className="mt-6 max-w-sm text-paper/60">Afternotes by Eden · Coffee &amp; Kitchen. A pure vegetarian kitchen with a zero-proof bar and a chef&apos;s counter.</p>
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="font-display text-2xl">Find us</h2>
            <address className="mt-3 not-italic leading-relaxed text-paper/75">
              {SITE.address.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </address>
            <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-amber underline underline-offset-4 hover:text-paper">
              Open in Google Maps
            </a>
          </div>
          <div>
            <h2 className="font-display text-2xl">Hours</h2>
            <p className="mt-3 text-paper/75">{SITE.hoursLabel}</p>
            <p className="text-paper/55">{SITE.priceForTwo}</p>
          </div>
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="font-display text-2xl">Talk to us</h2>
            <ul className="mt-3 space-y-2 text-paper/80">
              <li><a href={`tel:${SITE.phoneTel}`} className="hover:text-amber">{SITE.phoneDisplay}</a></li>
              <li><a href={whatsappLink("Hi Afternotes!")} target="_blank" rel="noopener noreferrer" className="hover:text-amber">WhatsApp us</a></li>
              <li><a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-amber">Instagram {SITE.instagramHandle}</a></li>
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl">Explore</h2>
            <ul className="mt-3 space-y-2 text-paper/80">
              <li><Link href="/menu" className="hover:text-amber">Live menu</Link></li>
              <li><Link href="/#reserve" className="hover:text-amber">Reserve a table</Link></li>
              <li><Link href="/#events" className="hover:text-amber">Private events</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-16 max-w-7xl border-t hairline px-5 pt-6 text-sm text-paper/45 md:px-10">
        © {new Date().getFullYear()} Afternotes by Eden. Salt Lake, Kolkata.
      </p>
    </footer>
  );
}
