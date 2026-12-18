import { EventsSection } from "@/components/EventsSection";
import { Hero } from "@/components/Hero";
import { House } from "@/components/House";
import { InstagramSection } from "@/components/InstagramSection";
import { MenuPreview } from "@/components/MenuPreview";
import { ReelsStrip } from "@/components/ReelsStrip";
import { Reserve } from "@/components/Reserve";
import { Sit } from "@/components/Sit";
import { Statement } from "@/components/Statement";
import { DoorIntro } from "@/components/fx/DoorIntro";
import { loadPublicMenu } from "@/lib/menu";
import { addDays, istNow } from "@/lib/time";
import { isZone } from "@/lib/zones";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ zone?: string }> }) {
  const { zone } = await searchParams;
  const today = istNow().date;
  const [{ items }, advanceDays] = await Promise.all([
    loadPublicMenu(),
    getSettings().then((s) => s.advanceDays).catch(() => 60),
  ]);

  return (
    <main>
      <DoorIntro />
      <Hero />
      <Statement />
      <House />
      <Sit />
      <MenuPreview items={items} />
      <ReelsStrip />
      <Reserve todayIst={today} maxDate={addDays(today, advanceDays)} defaultZone={isZone(zone) ? zone : undefined} />
      <EventsSection />
      <InstagramSection />
    </main>
  );
}
