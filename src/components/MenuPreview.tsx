import Link from "next/link";
import type { MenuItem } from "@/lib/menu-meta";
import { Photo } from "./Photo";
import { JainTag, VegMark, rupees } from "./menu-ui";

/** Photographed dishes straight from Postgres: sold-out ones grey out here the moment the floor toggles them. */
export function MenuPreview({ items }: { items: MenuItem[] }) {
  const picks = items.filter((i) => i.image).sort((a, b) => Number(b.signature) - Number(a.signature) || a.sortOrder - b.sortOrder).slice(0, 6);
  if (!picks.length) return null;
  return (
    <section id="menu" className="bg-door py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 className="display-lg">From the kitchen</h2>
            <p className="prose-soft mt-4 text-lg text-paper/75">
              A pure vegetarian kitchen with a live teppanyaki line and a zero-proof bar. This list is live: what&apos;s sold out is greyed out.
            </p>
          </div>
          <Link href="/menu" className="btn btn-brass self-start md:self-auto">
            Explore the live menu
          </Link>
        </div>

        <ul className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((it) => (
            <li key={it.id} className={it.soldOut ? "is-sold-out" : ""}>
              {it.image ? (
                <div className="arch relative aspect-[4/5] bg-night">
                  <Photo name={it.image.replace("/media/img/", "").replace(".webp", "")} alt={it.name} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" />
                </div>
              ) : null}
              <div className="mt-5 flex items-start justify-between gap-4">
                <h3 className="flex items-center gap-2.5 font-display text-2xl leading-tight">
                  <VegMark className="bg-paper" />
                  {it.name}
                </h3>
                <p className="font-display text-2xl tabular-nums">{rupees(it.priceInr)}</p>
              </div>
              <p className="mt-1.5 text-paper/65">{it.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {it.jain && <JainTag />}
                {it.soldOut && <span className="rounded-full border border-paper/50 px-2 py-0.5 text-[0.72rem] font-medium">Sold out today</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
