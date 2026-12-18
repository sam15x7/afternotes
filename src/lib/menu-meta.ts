import type { MenuCategory } from "./validators";

export const CATEGORY_LABELS: Record<MenuCategory, { label: string; blurb: string }> = {
  coffee: { label: "Specialty Coffee & Cold Brews", blurb: "Single-origin pours, cold brews and mocktails from the bar." },
  small: { label: "Small Plates", blurb: "Made for the middle of the table." },
  teppanyaki: { label: "Teppanyaki & Asian", blurb: "From the hot iron and the wok." },
  mains: { label: "North Indian & Continental", blurb: "Slow gravies, wood-fired and pan-roasted." },
  desserts: { label: "Desserts", blurb: "Finish slowly." },
};
export const CATEGORY_ORDER: MenuCategory[] = ["coffee", "small", "teppanyaki", "mains", "desserts"];

export interface MenuItem {
  id: number;
  slug: string;
  category: MenuCategory;
  name: string;
  description: string;
  priceInr: number;
  veg: boolean;
  jain: boolean;
  signature: boolean;
  soldOut: boolean;
  active: boolean;
  isSample: boolean;
  image: string | null;
  sortOrder: number;
}
