import Link from "next/link";
import { dayPhase, openStatus } from "@/lib/time";
import { SITE } from "@/lib/site";
import { HeroVideo } from "./HeroVideo";
import { OpenBadge } from "./OpenBadge";
import { Photo } from "./Photo";
import { HeroScroll } from "./fx/HeroScroll";
import { Parallax } from "./fx/Parallax";

/** What the room is doing right now (Kolkata time). */
const GREETING = {
  dawn: "The glasshouse is filling with morning light.",
  day: "Long lunches, slow coffee, good light.",
  dusk: "The lamps are being lit.",
  night: "Candlelight, teppan and a zero-proof nightcap.",
} as const;

const HEADLINE = SITE.tagline.split(" ");

export function Hero() {
  const status = openStatus();
  const phase = dayPhase();
  return (
    <section id="top" data-phase={phase} className="hero relative isolate min-h-[100svh] overflow-hidden bg-lacquer">
      <HeroScroll targetId="top" />
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" aria-hidden />

      <div className="mx-auto grid min-h-[100svh] max-w-[90rem] items-end gap-10 px-5 pb-28 pt-28 md:grid-cols-[1.05fr_0.95fr] md:items-center md:gap-8 md:px-12 md:pb-16">
        {/* The film: full-bleed behind the type on phones, an arched window with a brass frame on larger screens */}
        <div className="hero-film absolute inset-0 -z-10 md:static md:z-0 md:order-2 md:aspect-[9/16] md:h-[min(84svh,50rem)] md:justify-self-center">
          {/* The brass keyline lives on the outer wrapper: the arch itself clips anything outside its edge */}
          <div className="arch-frame relative h-full w-full">
            <div className="hero-door arch-md relative h-full w-full">
              <HeroVideo />
              <div className="hero-scrim absolute inset-0" aria-hidden />
            </div>
          </div>
          {/* A second window, set in front for depth */}
          <Parallax speed={-0.07} className="pointer-events-none absolute -bottom-[3%] -left-[34%] hidden w-[46%] md:block">
            <div className="hero-fade arch relative aspect-[3/4] border border-brass/50 bg-night shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]" style={{ ["--d" as string]: "1.5s" }}>
              <Photo name="sign-night" alt="The afternotes sign glowing above the entrance at night" sizes="(min-width: 768px) 16vw, 0px" position="50% 38%" />
            </div>
          </Parallax>
        </div>

        <div className="hero-copy relative z-10 md:order-1">
          <div className="hero-rise" style={{ ["--d" as string]: "0.5s" }}>
            <OpenBadge initial={status} />
          </div>
          <h1 className="display-xl display-hero mt-7 max-w-[13ch] md:max-w-[15ch]" aria-label={SITE.tagline}>
            {HEADLINE.map((w, i) => (
              <span key={i} aria-hidden>
                <span className="hero-word" style={{ ["--i" as string]: i }}>
                  <span>{w}</span>
                </span>{" "}
              </span>
            ))}
          </h1>
          <p className="hero-rise mt-6 max-w-md text-lg text-paper/85" style={{ ["--d" as string]: "1.05s" }}>
            Afternotes by Eden. A pure vegetarian coffee &amp; kitchen in Salt Lake, Kolkata, with a zero-proof bar, live teppanyaki and a chef&apos;s counter for fourteen.
          </p>
          <p className="hero-rise mt-3 font-display text-xl italic text-candle/90" style={{ ["--d" as string]: "1.2s" }}>
            {GREETING[phase]}
          </p>
          <div className="hero-rise mt-9 flex flex-col gap-3 sm:flex-row" style={{ ["--d" as string]: "1.35s" }}>
            <Link href="/#reserve" className="btn btn-brass">
              Reserve a table
            </Link>
            <Link href="/menu" className="btn btn-ghost">
              Explore the live menu
            </Link>
          </div>
          <dl className="hero-rise mt-12 hidden max-w-lg grid-cols-3 gap-6 border-t hairline pt-6 text-sm sm:grid" style={{ ["--d" as string]: "1.5s" }}>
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

      <a href="#statement" aria-label="Scroll to the next section" className="hero-fade hero-cue absolute bottom-5 left-12 hidden md:block" style={{ ["--d" as string]: "2s" }}>
        <span />
      </a>
    </section>
  );
}
