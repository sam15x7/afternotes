import { query } from "./db";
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
