import Link from "next/link";
import type { MenuItem } from "@/lib/menu-meta";
import { ArchPhoto } from "./fx/ArchPhoto";
import { Reveal } from "./fx/Reveal";
import { JainTag, SignatureTag, VegMark, rupees } from "./menu-ui";

/** Photographed dishes straight from Postgres: sold-out ones grey out here the moment the floor toggles them. */
export function MenuPreview({ items }: { items: MenuItem[] }) {
  const picks = items.filter((i) => i.image).sort((a, b) => Number(b.signature) - Number(a.signature) || a.sortOrder - b.sortOrder).slice(0, 6);
  if (!picks.length) return null;
  const imgName = (it: MenuItem) => it.image!.replace("/media/img/", "").replace(".webp", "");
  return (
    <section id="menu" aria-labelledby="kitchen-title" className="relative overflow-hidden bg-door px-5 py-28 md:px-12 md:py-40">
      <div className="pointer-events-none absolute inset-0" aria-hidden style={{ background: "radial-gradient(60% 40% at 12% 8%, rgb(232 185 106 / 0.12), transparent 70%)" }} />
      <div className="relative mx-auto max-w-[90rem]">
        <Reveal variant="fade" className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <h2 id="kitchen-title" className="display-lg">From the kitchen</h2>
            <p className="prose-soft mt-5 text-lg text-paper/75">
              Pure vegetarian, cooked in front of you on the teppan and in the Eden wood-fired oven. This list is live: what&apos;s sold out greys out as it goes.
            </p>
          </div>
          <Link href="/menu" className="btn btn-brass self-start md:self-auto">
            Open the full menu
          </Link>
        </Reveal>

        <ul className="mt-16 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((it, i) => (
            <li key={it.id} className={`group ${it.soldOut ? "is-sold-out" : ""} ${i % 3 === 1 ? "lg:mt-16" : i % 3 === 2 ? "lg:mt-6" : ""}`}>
              <ArchPhoto name={imgName(it)} alt={it.name} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" frame hover delay={(i % 3) * 0.1} />
              <div className="mt-7">
                <div className="flex items-baseline gap-3">
                  <h3 className="flex min-w-0 items-center gap-2.5 font-display text-[1.65rem] font-light leading-tight md:text-[1.85rem]">
                    <VegMark className="bg-paper" />
                    <span className="min-w-0">{it.name}</span>
                  </h3>
                  <span className="leader opacity-40" aria-hidden />
                  <p className="font-display text-[1.65rem] font-light tabular-nums md:text-[1.85rem]">{rupees(it.priceInr)}</p>
                </div>
                <p className="mt-2 max-w-md text-paper/68">{it.description}</p>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {it.signature && <SignatureTag />}
                  {it.jain && <JainTag />}
                  {it.soldOut && <span className="rounded-full border border-paper/50 px-2 py-0.5 text-[0.72rem] font-medium">Sold out today</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
