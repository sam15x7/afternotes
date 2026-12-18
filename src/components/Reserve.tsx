import { Photo } from "./Photo";
import { ReservationForm } from "./ReservationForm";
import { Reveal } from "./fx/Reveal";
import { SITE, whatsappLink } from "@/lib/site";
import type { Zone } from "@/lib/zones";

/** The booking section: lamplit backdrop, a short note on the left that stays in view, and the reservation card on cream stationery. */
export function Reserve({ todayIst, maxDate, defaultZone }: { todayIst: string; maxDate: string; defaultZone?: Zone }) {
  return (
    <section id="reserve" aria-labelledby="reserve-title" className="relative isolate overflow-clip bg-door px-5 py-28 md:px-12 md:py-40">
      <div className="absolute inset-0 -z-20 opacity-[0.22]" aria-hidden>
        <Photo name="palm-lamp" alt="" sizes="100vw" position="50% 38%" />
      </div>
      <div
        className="absolute inset-0 -z-10"
        aria-hidden
        style={{
          background:
            "linear-gradient(180deg, var(--color-door) 0%, rgb(15 59 42 / 0.62) 32%, rgb(15 59 42 / 0.78) 70%, var(--color-door) 100%), radial-gradient(46% 40% at 88% 8%, rgb(232 185 106 / 0.2), transparent 72%), radial-gradient(40% 36% at 4% 92%, rgb(232 185 106 / 0.1), transparent 72%)",
        }}
      />

      <div className="mx-auto grid max-w-[90rem] gap-14 md:grid-cols-[0.74fr_1.26fr] md:gap-20">
        <Reveal variant="fade" className="md:sticky md:top-28 md:self-start">
          <h2 id="reserve-title" className="display-lg">Reserve a table</h2>
          <p className="prose-soft mt-6 text-lg text-paper/80">
            Pick your day, your corner and your time. We check the room live, so the table you see is the table you get.
          </p>
          <div className="brass-rule mt-10 max-w-sm" aria-hidden />
          <dl className="mt-8 space-y-6">
            <div>
              <dt className="font-display text-xl italic text-candle/85">Open daily</dt>
              <dd className="mt-0.5 text-lg">7:30 AM – 11:30 PM</dd>
            </div>
            <div>
              <dt className="font-display text-xl italic text-candle/85">Prefer to talk?</dt>
              <dd className="mt-0.5 text-lg">
                <a className="u-link hover:text-amber" href={`tel:${SITE.phoneTel}`}>{SITE.phoneDisplay}</a>
                <span className="mx-2 text-paper/35" aria-hidden>/</span>
                <a className="u-link hover:text-amber" href={whatsappLink("Hi Afternotes! I'd like to book a table.")} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </dd>
            </div>
            <div>
              <dt className="font-display text-xl italic text-candle/85">Jain guests</dt>
              <dd className="mt-0.5 max-w-sm text-paper/80">Tick Jain / No Onion-Garlic and the kitchen is told before you arrive.</dd>
            </div>
          </dl>
        </Reveal>

        <Reveal variant="rise" delay={0.1} className="on-paper paper-card relative rounded-[2rem] p-6 text-ink shadow-[0_50px_100px_-40px_rgba(0,0,0,0.85)] sm:p-10 md:p-12">
          <span className="pointer-events-none absolute inset-2.5 rounded-[1.5rem] border border-brass/50" aria-hidden />
          <div className="relative">
            <ReservationForm todayIst={todayIst} maxDate={maxDate} defaultZone={defaultZone} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
