import Link from "next/link";
import { Photo } from "./Photo";
import { ZONE_INFO, type Zone } from "@/lib/zones";

const ZONE_CARDS: { zone: Zone; img: string; pos: string; alt: string }[] = [
  { zone: "glasshouse", img: "glasshouse-sip", pos: "62% 50%", alt: "A hand holding a glass of zero-proof wine among sunlit plants" },
  { zone: "courtyard", img: "dish-edamame", pos: "50% 50%", alt: "A salad on a stone table in the open-air seating" },
  { zone: "indoor", img: "space-studio", pos: "50% 55%", alt: "The studio: dark red walls, chef's counter and herringbone floor" },
];

const ROOMS = [
  { img: "space-fascia", name: "The Fascia", note: "Glows from far away, so you find us easily.", pos: "50% 40%" },
  { img: "space-lobby", name: "The Lobby", note: "Green plaster, arched glass, the first deep breath.", pos: "50% 55%" },
  { img: "space-lounge", name: "The Lounge", note: "Long breakfasts and slow lunches under the sign.", pos: "50% 55%" },
  { img: "space-hall", name: "The Hall", note: "The social seating, under a wall of line-drawn faces.", pos: "50% 60%" },
  { img: "space-studio", name: "The Studio", note: "Teppanyaki dine-in and the chef's counter.", pos: "50% 60%" },
  { img: "space-corner", name: "The Conversation Corner", note: "Pick up a book or a board game, stay a while.", pos: "50% 55%" },
];

export function Spaces() {
  return (
    <section id="spaces" className="on-paper bg-paper py-24 text-ink md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
          <h2 className="display-lg">Pick your corner</h2>
          <p className="prose-soft text-lg text-ink/75">
            Glass and greenery in the morning, lamplight by night. Choose where you&apos;d like to sit and we&apos;ll hold it for you.
          </p>
        </div>

        <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-8">
          {ZONE_CARDS.map(({ zone, img, pos, alt }, i) => (
            <article key={zone} className={i === 1 ? "md:mt-14" : ""}>
              <div className="arch relative aspect-[4/5] bg-door/10">
                <Photo name={img} alt={alt} sizes="(min-width: 768px) 30vw, 90vw" position={pos} />
              </div>
              <h3 className="display-md mt-6">{ZONE_INFO[zone].label}</h3>
              <p className="mt-2 max-w-xs text-ink/70">{ZONE_INFO[zone].blurb}</p>
              <Link href={`/?zone=${zone}#reserve`} className="mt-4 inline-block border-b border-door pb-0.5 font-medium text-door hover:text-moss">
                Reserve {ZONE_INFO[zone].short}
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-24">
          <h3 className="display-md">Rooms of afternotes</h3>
          <ul className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:-mx-10 md:px-10">
            {ROOMS.map((r) => (
              <li key={r.name} className="w-[72vw] max-w-[22rem] shrink-0 snap-start">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-door/10">
                  <Photo name={r.img} alt={`${r.name} at afternotes`} sizes="22rem" position={r.pos} />
                </div>
                <p className="mt-4 font-display text-2xl">{r.name}</p>
                <p className="text-ink/65">{r.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
