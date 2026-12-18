import type { Metadata } from "next";
import Link from "next/link";
import { MenuExplorer } from "@/components/MenuExplorer";
import { loadPublicMenu } from "@/lib/menu";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Menu",
  description: "The afternotes menu, always current: specialty coffee, zero-proof drinks, small plates, teppanyaki, North Indian and continental, desserts. Pure vegetarian, with Jain options.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const { items, live } = await loadPublicMenu();
  return (
    <main className="on-paper min-h-screen bg-paper pb-32 pt-28 text-ink md:pb-24">
      <div className="mx-auto max-w-4xl px-5 md:px-10">
        <h1 className="display-lg">The menu</h1>
        <p className="prose-soft mt-4 text-lg text-ink/75">
          A pure vegetarian kitchen. Dishes that sell out grey out here as they go, so what you see is what we can serve right now.
        </p>
        <p className="mt-3 max-w-xl text-sm text-ink/55">
          Jain guests: dishes marked <span className="font-medium text-ink/80">Jain option</span> can be prepared without onion or garlic. Tell us when you reserve, or ask your server.
        </p>
        {items.length === 0 ? (
          <p className="py-24 text-center text-ink/60">
            The menu is taking a moment to load. Please refresh, or ask the team to bring one to your table.
          </p>
        ) : (
          <MenuExplorer initial={items} initialLive={live} />
        )}
        <div className="mt-16 flex flex-col items-start gap-4 border-t hairline pt-10 sm:flex-row sm:items-center sm:justify-between">
          <p className="display-md">Hungry already?</p>
          <Link href="/#reserve" className="btn btn-door">
            Reserve a table
          </Link>
        </div>
      </div>
    </main>
  );
}
