import Link from "next/link";
import { openStatus } from "@/lib/time";
import { SITE } from "@/lib/site";
import { HeroVideo } from "./HeroVideo";
import { OpenBadge } from "./OpenBadge";

export function Hero() {
  const status = openStatus();
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden bg-night">
      {/* Atmosphere: lamplight bleeding in from the side */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_85%_30%,rgba(232,185,106,0.16),transparent_70%)]" aria-hidden />

      <div className="mx-auto grid min-h-[100svh] max-w-7xl items-center gap-10 px-5 pb-28 pt-28 md:grid-cols-[1.15fr_0.85fr] md:gap-16 md:px-10 md:pb-16">
        {/* Media: full-bleed on phones, arched window on larger screens */}
        <div className="absolute inset-0 -z-10 md:relative md:inset-auto md:z-0 md:order-2 md:justify-self-end md:w-full md:max-w-[26rem]">
          <div className="hero-door arch-frame relative h-full w-full md:aspect-[9/15] md:h-auto md:arch">
            <HeroVideo />
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/55 to-night/35 md:bg-gradient-to-t md:from-night/45 md:via-transparent md:to-transparent" aria-hidden />
          </div>
        </div>

        <div className="relative md:order-1">
          <div className="hero-rise hero-rise-1">
            <OpenBadge initial={status} />
          </div>
          <h1 className="display-xl hero-rise hero-rise-2 mt-7 max-w-[14ch] md:max-w-[15ch]">
            Best things linger long after they&apos;re gone
          </h1>
          <p className="hero-rise hero-rise-3 prose-soft mt-6 text-lg text-paper/80">
            Afternotes by Eden. Specialty coffee, a zero-proof bar, live teppanyaki and a 14-seat chef&apos;s counter in Salt Lake, Kolkata.
          </p>
          <div className="hero-rise hero-rise-4 mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/#reserve" className="btn btn-brass">
              Reserve a table
            </Link>
            <Link href="/menu" className="btn btn-ghost">
              Explore live menu
            </Link>
          </div>
          <dl className="hero-rise hero-rise-4 mt-12 grid max-w-xl grid-cols-3 gap-6 border-t hairline pt-6 text-sm">
            <div>
              <dt className="text-paper/55">Kitchen</dt>
              <dd className="mt-1 text-base">Pure vegetarian</dd>
            </div>
            <div>
              <dt className="text-paper/55">Open daily</dt>
              <dd className="mt-1 text-base">7:30 AM – 11:30 PM</dd>
            </div>
            <div>
              <dt className="text-paper/55">For two</dt>
              <dd className="mt-1 text-base">{SITE.priceForTwo.replace(" for two", "")}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
