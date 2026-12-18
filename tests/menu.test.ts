import { beforeEach, describe, expect, it } from "vitest";
import { addMenuItem, listAllMenu, listPublicMenu, updateMenuItem } from "../src/lib/menu";
import { seedAll, seedMenu, MENU_SEED } from "../src/lib/seed";
import { resetDb } from "./helpers";
import { query } from "../src/lib/db";

beforeEach(async () => {
  await resetDb();
  await seedAll(new Date("2026-12-20T05:00:00Z"));
});

describe("menu stock & editing", () => {
  it("seeds the named dishes, all vegetarian, flagged as editable samples", async () => {
    const menu = await listPublicMenu();
    const names = menu.map((m) => m.name);
    for (const n of ["Kunafa Dahi Kebab", "Avocado Bao", "Miso Ramen", "Hummus & Pita", "Cold Brew"]) expect(names).toContain(n);
    expect(names.some((n) => /Zero-Proof/.test(n))).toBe(true);
    expect(menu.every((m) => m.veg && m.isSample)).toBe(true);
    expect(new Set(menu.map((m) => m.category)).size).toBe(5);
  });

  it("toggling Sold Out is reflected on the guest menu immediately", async () => {
    const before = (await listPublicMenu()).find((m) => m.slug === "miso-ramen")!;
    expect(before.soldOut).toBe(false);
    await updateMenuItem(before.id, { soldOut: true });
    expect((await listPublicMenu()).find((m) => m.slug === "miso-ramen")!.soldOut).toBe(true);
    await updateMenuItem(before.id, { soldOut: false });
    expect((await listPublicMenu()).find((m) => m.slug === "miso-ramen")!.soldOut).toBe(false);
  });

  it("edits prices, adds items, and hides archived dishes from guests only", async () => {
    const bao = (await listPublicMenu()).find((m) => m.slug === "avocado-bao")!;
    await updateMenuItem(bao.id, { priceInr: 499 });
    expect((await listPublicMenu()).find((m) => m.id === bao.id)!.priceInr).toBe(499);

    const added = await addMenuItem({ name: "Burrata Toast", description: "", category: "small", priceInr: 450, veg: true, jain: false, signature: false });
    expect((await listPublicMenu()).some((m) => m.id === added.id)).toBe(true);
    const dup = await addMenuItem({ name: "Burrata Toast", description: "", category: "small", priceInr: 450, veg: true, jain: false, signature: false });
    expect(dup.slug).not.toBe(added.slug);

    await updateMenuItem(added.id, { active: false });
    expect((await listPublicMenu()).some((m) => m.id === added.id)).toBe(false);
    expect((await listAllMenu()).some((m) => m.id === added.id)).toBe(true);
  });

  it("re-running the seed is idempotent and never overwrites ops edits", async () => {
    const it0 = (await listPublicMenu()).find((m) => m.slug === "cold-brew")!;
    await updateMenuItem(it0.id, { soldOut: true, priceInr: 300 });
    const [{ n: before }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM menu_items");
    await seedMenu();
    await seedAll();
    const [{ n: after }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM menu_items");
    expect(after).toBe(before);
    expect(after).toBe(MENU_SEED.length);
    const again = (await listPublicMenu()).find((m) => m.slug === "cold-brew")!;
    expect(again).toMatchObject({ soldOut: true, priceInr: 300 });
    const [{ n: demo }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM reservations WHERE code LIKE 'DEMO-%'");
    expect(demo).toBeGreaterThan(10);
  });
});
