import { EventsSection } from "@/components/EventsSection";
import { Hero } from "@/components/Hero";
import { InstagramSection } from "@/components/InstagramSection";
import { MenuPreview } from "@/components/MenuPreview";
import { ReelsStrip } from "@/components/ReelsStrip";
import { ReservationForm } from "@/components/ReservationForm";
import { Spaces } from "@/components/Spaces";
import { listPublicMenu } from "@/lib/menu";
import { SITE, whatsappLink } from "@/lib/site";
import { addDays, istNow } from "@/lib/time";
import { isZone } from "@/lib/zones";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ zone?: string }> }) {
  const { zone } = await searchParams;
  const today = istNow().date;
  const [items, advanceDays] = await Promise.all([
    listPublicMenu().catch(() => []),
    getSettings().then((s) => s.advanceDays).catch(() => 60),
  ]);

  return (
    <main>
      <Hero />
      <Spaces />
      <MenuPreview items={items} />
      <ReelsStrip />
      <InstagramSection />

      <section id="reserve" className="bg-door py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-[0.8fr_1.2fr] md:gap-20 md:px-10">
          <div className="md:sticky md:top-28 md:self-start">
            <h2 className="display-lg">Reserve a table</h2>
            <p className="prose-soft mt-5 text-lg text-paper/75">
              Pick your day, your corner and your time. We check the room live, so the table you see is the table you get.
            </p>
            <dl className="mt-10 space-y-5 border-t hairline pt-8">
              <div>
                <dt className="text-paper/55">Open daily</dt>
                <dd className="text-lg">7:30 AM – 11:30 PM</dd>
              </div>
              <div>
                <dt className="text-paper/55">Prefer to talk?</dt>
                <dd className="text-lg">
                  <a className="hover:text-amber" href={`tel:${SITE.phoneTel}`}>{SITE.phoneDisplay}</a>
                  {" · "}
                  <a className="hover:text-amber" href={whatsappLink("Hi Afternotes! I'd like to book a table.")} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </dd>
              </div>
              <div>
                <dt className="text-paper/55">Jain guests</dt>
                <dd className="text-lg">Tick Jain / No Onion-Garlic and the kitchen is told before you arrive.</dd>
              </div>
            </dl>
          </div>
          <div className="on-paper rounded-[2rem] bg-paper p-6 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] sm:p-10">
            <ReservationForm todayIst={today} maxDate={addDays(today, advanceDays)} defaultZone={isZone(zone) ? zone : undefined} />
          </div>
        </div>
      </section>

      <EventsSection />
    </main>
  );
}
