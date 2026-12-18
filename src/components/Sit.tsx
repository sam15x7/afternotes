import Link from "next/link";
import { Photo } from "./Photo";
import { Reveal } from "./fx/Reveal";
import { ZONES, ZONE_INFO, type Zone } from "@/lib/zones";

const PANELS: Record<Zone, { img: string; pos: string; alt: string; mood: string }> = {
  glasshouse: { img: "glasshouse-sip", pos: "64% 50%", alt: "A hand holding a glass of zero-proof wine among sunlit plants", mood: "Best at breakfast and long lunches, when the light does the decorating." },
  courtyard: { img: "palm-lamp", pos: "50% 45%", alt: "A palm and a glass lamp glowing in the open-air seating at night", mood: "Best after dark, under the palms, with something cold and clear in your glass." },
  indoor: { img: "space-studio", pos: "50% 55%", alt: "The studio: dark red walls, chef's counter and herringbone floor", mood: "Best for dinner and for conversation that doesn't need to be shared." },
};

/** Choose a corner: three tall panels that open as you point at them. Each one carries you to the reservation with that zone chosen. */
export function Sit() {
  return (
    <section id="sit" aria-labelledby="sit-title" className="relative bg-lacquer px-5 py-28 md:px-12 md:py-40">
      <div className="mx-auto max-w-[90rem]">
        <Reveal variant="fade" className="grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
          <h2 id="sit-title" className="display-lg">Where would you like to sit?</h2>
          <p className="prose-soft text-lg text-paper/75">
            Three ways to spend an afternoon. Choose one and we&apos;ll hold it for you.
          </p>
        </Reveal>

        <div className="zone-row mt-14">
          {ZONES.map((z, i) => (
            <Reveal key={z} variant="rise" delay={i * 0.12} className="zone-panel group relative min-h-[26rem] overflow-hidden rounded-[1.75rem] bg-night">
              <Photo name={PANELS[z].img} alt={PANELS[z].alt} sizes="(min-width: 900px) 50vw, 94vw" position={PANELS[z].pos} className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]" />
              <div className="absolute inset-0 bg-gradient-to-t from-lacquer via-lacquer/45 to-lacquer/5" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                <h3 className="font-display text-[clamp(2rem,3.2vw,2.9rem)] font-light leading-none">{ZONE_INFO[z].label}</h3>
                <p className="mt-3 max-w-sm text-paper/80">{ZONE_INFO[z].blurb}</p>
                <p className="mt-2 max-w-sm text-sm italic text-candle/80">{PANELS[z].mood}</p>
                <Link href={`/?zone=${z}#reserve`} className="btn btn-brass mt-6 !min-h-11">
                  Reserve {ZONE_INFO[z].short}
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
