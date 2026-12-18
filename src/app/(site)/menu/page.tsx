import type { Metadata } from "next";
import Link from "next/link";
import { MenuExplorer } from "@/components/MenuExplorer";
import { Photo } from "@/components/Photo";
import { loadPublicMenu } from "@/lib/menu";

export const revalidate = 15; // served from the edge cache; the page itself refreshes sold-out status live

export const metadata: Metadata = {
  title: "Live Menu",
  description: "The afternotes menu, always current: specialty coffee, zero-proof drinks, small plates, teppanyaki, North Indian and continental, desserts. Pure vegetarian, with Jain options.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const { items, live } = await loadPublicMenu();
  return (
    <main id="top">
      {/* Dark opening: the glasshouse behind the title, then the paper menu slides up over it */}
      <section className="relative isolate overflow-clip bg-lacquer px-5 pb-32 pt-40 md:px-12 md:pb-44 md:pt-56">
        <div className="absolute inset-0 -z-20" aria-hidden>
          <Photo name="glasshouse-sip" alt="" sizes="100vw" position="64% 46%" priority />
        </div>
        <div
          className="absolute inset-0 -z-10"
          aria-hidden
          style={{
            background:
              "linear-gradient(180deg, rgb(4 19 14 / 0.78) 0%, rgb(4 19 14 / 0.62) 45%, var(--color-lacquer) 100%), radial-gradient(55% 60% at 82% 18%, rgb(232 185 106 / 0.2), transparent 70%)",
          }}
        />
        <div className="mx-auto max-w-[90rem]">
          <h1 className="display-xl rise-in">The menu</h1>
          <p className="prose-soft rise-in mt-7 text-lg text-paper/85 md:text-xl" style={{ ["--d" as string]: "0.15s" }}>
            A pure vegetarian kitchen. Dishes that sell out grey out here as they go, so what you see is what we can serve right now.
          </p>
          <p className="rise-in mt-4 max-w-xl text-paper/60" style={{ ["--d" as string]: "0.25s" }}>
            Jain guests: dishes marked <span className="font-medium text-paper/90">Jain option</span> can be prepared without onion or garlic. Tell us when you reserve, or ask your server.
          </p>
        </div>
      </section>

      <div className="on-paper paper-card relative -mt-12 rounded-t-[2.5rem] pb-40 text-ink md:-mt-20 md:rounded-t-[4rem] md:pb-32">
        <div className="pt-6 md:pt-10">
          {items.length === 0 ? (
            <p className="mx-auto max-w-xl px-5 py-24 text-center text-ink/60">
              The menu is taking a moment to load. Please refresh, or ask the team to bring one to your table.
            </p>
          ) : (
            <MenuExplorer initial={items} initialLive={live} />
          )}
        </div>

        <div className="mx-auto mt-24 max-w-5xl px-5 md:px-12">
          <div className="flex flex-col items-start gap-6 border-t hairline pt-12 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-display text-[clamp(2rem,4vw,3rem)] font-light leading-tight">Hungry already?</p>
            <Link href="/#reserve" className="btn btn-door">
              Reserve a table
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
