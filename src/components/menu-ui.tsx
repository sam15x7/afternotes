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

/** One dish row, used on the printed-paper menu page. */
export function DishRow({ item }: { item: MenuItem }) {
  return (
    <li className={`grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-5 ${item.soldOut ? "is-sold-out" : ""}`} aria-label={item.soldOut ? `${item.name}, sold out today` : undefined}>
      <div className="flex min-w-0 gap-4">
        {item.image && (
          <div className="arch-sm relative hidden h-24 w-[4.5rem] shrink-0 bg-door/10 sm:block">
            <Photo name={item.image.replace("/media/img/", "").replace(".webp", "")} alt={item.name} sizes="72px" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-display text-[1.45rem] font-medium leading-tight">
            {item.veg && <VegMark />}
            <span>{item.name}</span>
          </h3>
          {item.description && <p className="mt-1.5 max-w-[34rem] text-[0.98rem] leading-snug text-ink/70">{item.description}</p>}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {item.signature && <SignatureTag />}
            {item.jain && <JainTag />}
            {item.soldOut && (
              <span className="rounded-full border border-ink/40 px-2 py-0.5 text-[0.72rem] font-medium leading-tight text-ink/80">Sold out today</span>
            )}
          </div>
        </div>
      </div>
      <p className={`font-display text-[1.4rem] font-medium tabular-nums ${item.soldOut ? "line-through decoration-ink/40" : ""}`}>{rupees(item.priceInr)}</p>
    </li>
  );
}
