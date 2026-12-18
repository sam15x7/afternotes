import type { MenuItem } from "@/lib/menu-meta";
import { Photo } from "./Photo";

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The Indian green-square vegetarian mark. */
export function VegMark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-grid h-[15px] w-[15px] shrink-0 place-items-center border-[1.5px] border-[#2f8f4e] ${className}`} role="img" aria-label="Vegetarian">
      <span className="h-[7px] w-[7px] rounded-full bg-[#2f8f4e]" />
    </span>
  );
}

export function JainTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#dfe9a8] px-2 py-0.5 text-[0.72rem] font-medium leading-tight text-[#2a3a05]" title="Can be prepared without onion and garlic">
      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M5 19C5 10 10 5 20 4c0 10-5 15-15 15ZM5 19l8-8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Jain option
    </span>
  );
}

export function SignatureTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-leather/55 px-2 py-0.5 text-[0.72rem] font-medium leading-tight text-leather">
      <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden>
        <path d="m12 2 2.9 6.3 6.9.8-5.1 4.700 1.400 6.800L12 17.200 5.900 20.600l1.400-6.800L2.200 9.100l6.900-.8L12 2Z" />
      </svg>
      Chef&apos;s signature
    </span>
  );
}

/** One dish on the printed-paper menu: name, a dotted leader, the price, then the description in italic. */
export function DishRow({ item }: { item: MenuItem }) {
  return (
    <li className={`group flex gap-4 py-7 sm:gap-6 ${item.soldOut ? "is-sold-out" : ""}`} aria-label={item.soldOut ? `${item.name}, sold out today` : undefined}>
      {item.image && (
        <div className="arch-sm relative h-[6.6rem] w-[4.9rem] shrink-0 bg-door/10 shadow-[0_14px_24px_-16px_rgba(15,59,42,0.6)] sm:h-32 sm:w-24">
          <Photo
            name={item.image.replace("/media/img/", "").replace(".webp", "")}
            alt={item.name}
            sizes="96px"
            className="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.08]"
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="flex min-w-0 items-start gap-2.5 font-display text-[1.5rem] font-medium leading-tight sm:text-[1.7rem]">
            {item.veg && <VegMark className="mt-[0.24em]" />}
            <span className="min-w-0">{item.name}</span>
          </h3>
          <span className="leader" aria-hidden />
          <p className={`font-display text-[1.5rem] font-medium tabular-nums sm:text-[1.7rem] ${item.soldOut ? "line-through decoration-ink/40" : ""}`}>{rupees(item.priceInr)}</p>
        </div>
        {item.description && <p className="mt-1.5 max-w-[34rem] font-display text-[1.12rem] italic leading-snug text-ink/70">{item.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {item.signature && <SignatureTag />}
          {item.jain && <JainTag />}
          {item.soldOut && <span className="rounded-full border border-ink/40 px-2 py-0.5 text-[0.72rem] font-medium leading-tight text-ink/80">Sold out today</span>}
        </div>
      </div>
    </li>
  );
}
