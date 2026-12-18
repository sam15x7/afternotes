import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";
import { Logo } from "./Logo";
import { Reveal } from "./fx/Reveal";

/** The last room: the tagline as a closing line, then everything a guest needs to find the door. */
export function Footer() {
  const head = "font-display text-2xl font-light italic text-candle/85";
  const link = "u-link hover:text-amber";
  return (
    <footer id="visit" className="relative overflow-clip bg-lacquer px-5 pb-32 pt-28 md:px-12 md:pb-14 md:pt-40">
      <div className="pointer-events-none absolute inset-0" aria-hidden style={{ background: "radial-gradient(60% 50% at 50% 0%, rgb(232 185 106 / 0.1), transparent 72%)" }} />
      <div className="relative mx-auto max-w-[90rem]">
        <Reveal variant="fade" className="mx-auto max-w-5xl text-center">
          <p className="display-lg !font-light italic !leading-[1.05]">{SITE.tagline}.</p>
          <div className="brass-rule mx-auto mt-12 max-w-xs" aria-hidden />
          <div className="mt-10 flex justify-center">
            <Logo height={52} />
          </div>
          <p className="mx-auto mt-5 max-w-md text-paper/60">
            Afternotes by Eden. A pure vegetarian coffee &amp; kitchen with a zero-proof bar and a chef&apos;s counter.
          </p>
        </Reveal>

        <div className="mt-24 grid gap-12 border-t hairline pt-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className={head}>Find us</h2>
            <address className="mt-4 not-italic leading-relaxed text-paper/75">
              {SITE.address.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </address>
            <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer" className="u-link mt-4 inline-block text-amber hover:text-paper">
              Open in Google Maps
            </a>
          </div>
          <div>
            <h2 className={head}>Hours</h2>
            <p className="mt-4 text-paper/75">{SITE.hoursLabel}</p>
            <p className="mt-1 text-paper/55">{SITE.priceForTwo}</p>
          </div>
          <div>
            <h2 className={head}>Talk to us</h2>
            <ul className="mt-4 space-y-2 text-paper/80">
              <li><a href={`tel:${SITE.phoneTel}`} className={link}>{SITE.phoneDisplay}</a></li>
              <li><a href={whatsappLink("Hi Afternotes!")} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp us</a></li>
              <li><a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className={link}>Instagram {SITE.instagramHandle}</a></li>
            </ul>
          </div>
          <div>
            <h2 className={head}>Explore</h2>
            <ul className="mt-4 space-y-2 text-paper/80">
              <li><Link href="/menu" className={link}>Live menu</Link></li>
              <li><Link href="/#reserve" className={link}>Reserve a table</Link></li>
              <li><Link href="/#events" className={link}>Private events</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t hairline pt-6 text-sm text-paper/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Afternotes by Eden. Salt Lake, Kolkata.</p>
          <a href="#top" className="u-link self-start text-paper/65 hover:text-amber sm:self-auto">Back to the top</a>
        </div>
      </div>
    </footer>
  );
}
