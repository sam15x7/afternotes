import { unstable_cache } from "next/cache";
import { query } from "./db";
import { MENU_SEED } from "./seed";
import type { MenuCategory } from "./validators";

export { CATEGORY_LABELS, CATEGORY_ORDER, type MenuItem } from "./menu-meta";
import type { MenuItem } from "./menu-meta";

type Row = {
  id: number;
  slug: string;
  category: MenuCategory;
  name: string;
  description: string;
  price_inr: number;
  veg: boolean;
  jain: boolean;
  signature: boolean;
  sold_out: boolean;
  active: boolean;
  is_sample: boolean;
  image: string | null;
  sort_order: number;
};

const map = (r: Row): MenuItem => ({
  id: r.id,
  slug: r.slug,
  category: r.category,
  name: r.name,
  description: r.description,
  priceInr: r.price_inr,
  veg: r.veg,
  jain: r.jain,
  signature: r.signature,
  soldOut: r.sold_out,
  active: r.active,
  isSample: r.is_sample,
  image: r.image,
  sortOrder: r.sort_order,
});

const ORDER = `ORDER BY array_position(ARRAY['coffee','small','teppanyaki','mains','desserts'], category), sort_order, id`;

/** Guest-facing list: archived dishes never appear; sold-out ones do, greyed out. */
export async function listPublicMenu(): Promise<MenuItem[]> {
  return (await query<Row>(`SELECT * FROM menu_items WHERE active ${ORDER}`)).map(map);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

/** The standard menu, used only while the database can't be reached so /menu always opens. Nothing is marked sold out. */
export function standardMenu(): MenuItem[] {
  const perCat: Record<string, number> = {};
  return MENU_SEED.map((s, i) => {
    perCat[s.category] = (perCat[s.category] ?? 0) + 10;
    return {
      id: -(i + 1),
      slug: s.slug,
      category: s.category,
      name: s.name,
      description: s.description,
      priceInr: s.price,
      veg: true,
      jain: s.jain ?? false,
      signature: s.signature ?? false,
      soldOut: false,
      active: true,
      isSample: true,
      image: s.image ? `/media/img/${s.image}.webp` : null,
      sortOrder: perCat[s.category],
    };
  });
}

/** What guests see. `live` is false when we had to fall back to the standard menu (database unreachable or not yet seeded). */
export async function loadPublicMenu(): Promise<{ items: MenuItem[]; live: boolean }> {
  try {
    const items = await withTimeout(listPublicMenu(), 6000);
    if (items.length) return { items, live: true };
  } catch (e) {
    console.error("[menu] database unavailable, serving the standard menu:", e instanceof Error ? e.message : e);
  }
  return { items: standardMenu(), live: false };
}

/** Same data, kept for 15s per server so page loads don't each wait on the database. */
export const cachedPublicMenu = unstable_cache(loadPublicMenu, ["public-menu"], { revalidate: 15 });

export async function listAllMenu(): Promise<MenuItem[]> {
  return (await query<Row>(`SELECT * FROM menu_items ${ORDER}`)).map(map);
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export async function addMenuItem(input: {
  name: string;
  description: string;
  category: MenuCategory;
  priceInr: number;
  veg: boolean;
  jain: boolean;
  signature: boolean;
}): Promise<MenuItem> {
  const base = slugify(input.name) || "item";
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const rows = await query<Row>(
      `INSERT INTO menu_items (slug, category, name, description, price_inr, veg, jain, signature, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,
         COALESCE((SELECT max(sort_order) + 10 FROM menu_items WHERE category = $2), 10))
       ON CONFLICT (slug) DO NOTHING RETURNING *`,
      [slug, input.category, input.name, input.description, input.priceInr, input.veg, input.jain, input.signature],
    );
    if (rows[0]) return map(rows[0]);
  }
  throw new Error("Could not create a unique slug");
}

export async function updateMenuItem(
  id: number,
  patch: Partial<Pick<MenuItem, "name" | "description" | "priceInr" | "soldOut" | "active" | "veg" | "jain" | "signature">>,
): Promise<MenuItem | null> {
  const cols: Record<string, string> = {
    name: "name",
    description: "description",
    priceInr: "price_inr",
    soldOut: "sold_out",
    active: "active",
    veg: "veg",
    jain: "jain",
    signature: "signature",
  };
  const sets: string[] = [];
  const params: unknown[] = [id];
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || !cols[k]) continue;
    params.push(v);
    sets.push(`${cols[k]} = $${params.length}`);
  }
  if (!sets.length) return null;
  const rows = await query<Row>(
    `UPDATE menu_items SET ${sets.join(", ")}, updated_at = now() WHERE id = $1 RETURNING *`,
    params,
  );
  return rows[0] ? map(rows[0]) : null;
}
