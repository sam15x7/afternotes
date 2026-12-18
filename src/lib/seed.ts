/**
 * Idempotent seed data. Safe to run repeatedly:
 *   • menu items and settings use ON CONFLICT DO NOTHING, so edits made in the ops portal survive
 *   • demo reservations (codes DEMO-xx) are re-created relative to today's date in IST
 *   • demo event inquiries are only inserted into an empty table
 * Everything here is sample content: Afternotes is a pure vegetarian kitchen, so every dish is vegetarian.
 */
import { query } from "./db";
import { DEFAULT_SETTINGS } from "./settings";
import { addDays, istNow } from "./time";
import type { MenuCategory } from "./validators";

interface SeedItem {
  slug: string;
  category: MenuCategory;
  name: string;
  description: string;
  price: number;
  jain?: boolean;
  signature?: boolean;
  soldOut?: boolean;
  image?: string;
}

export const MENU_SEED: SeedItem[] = [
  // Specialty coffee, cold brews & the zero-proof bar
  { slug: "espresso", category: "coffee", name: "Espresso", description: "Double shot, single-origin, pulled slow.", price: 180, jain: true },
  { slug: "flat-white", category: "coffee", name: "Flat White", description: "Silky microfoam over a ristretto double.", price: 240, jain: true },
  { slug: "cold-brew", category: "coffee", name: "Cold Brew", description: "Steeped 18 hours, served over one large cube.", price: 280, jain: true, signature: true },
  { slug: "orange-cold-brew-tonic", category: "coffee", name: "Orange Cold Brew Tonic", description: "Cold brew, tonic, charred orange.", price: 320, jain: true },
  { slug: "doomsday-coffee", category: "coffee", name: "Doomsday Coffee", description: "Limited run. Green apple, espresso and cold foam, served with a collectible card.", price: 360, jain: true, signature: true, image: "sip-doomsday" },
  { slug: "affogato", category: "coffee", name: "Affogato", description: "Vanilla bean gelato drowned in hot espresso.", price: 340, jain: true },
  { slug: "sour-story", category: "coffee", name: "Sour Story (Zero-Proof)", description: "Citrus, bitters and aquafaba foam. All the ritual, none of the morning after.", price: 340, jain: true, signature: true, image: "sip-zeroproof" },
  { slug: "glasshouse-garden", category: "coffee", name: "Glasshouse Garden (Zero-Proof)", description: "Cucumber, basil and elderflower over crushed ice.", price: 300, jain: true, signature: true },
  { slug: "blue-pea-rose-spritz", category: "coffee", name: "Blue Pea Rose Spritz (Zero-Proof)", description: "Butterfly pea, rose, lime, soda. It changes colour at the table.", price: 320, jain: true },
  { slug: "spiced-guava-fizz", category: "coffee", name: "Spiced Guava Fizz (Zero-Proof)", description: "Pink guava, chilli-salt rim, sparkling water.", price: 290, jain: true },

  // Small plates
  { slug: "kunafa-dahi-kebab", category: "small", name: "Kunafa Dahi Kebab", description: "Hung-curd kebab in crisp kataifi, pistachio, honey-chilli drizzle.", price: 420, signature: true },
  { slug: "kunafa-paneer-doughnut", category: "small", name: "Kunafa Paneer Doughnut", description: "Creamy paneer tikka mousse on a crunchy kunafa doughnut, with house chutney.", price: 440, signature: true, image: "dish-kunafa" },
  { slug: "pea-et-cetera", category: "small", name: "Pea-et-cetera", description: "Green pea hummus, papad crisps and edible flowers.", price: 380, jain: true, signature: true, image: "dish-pea" },
  { slug: "hummus-and-pita", category: "small", name: "Hummus & Pita", description: "Classic chickpea hummus, olive oil, warm pita.", price: 360, jain: true },
  { slug: "avocado-bao", category: "small", name: "Avocado Bao", description: "Steamed bao, smashed avocado, pickled radish, sesame.", price: 460, signature: true },
  { slug: "chongqing-cheese", category: "small", name: "Chongqing Cheese", description: "Cheese in a Chongqing-style chilli glaze.", price: 480, image: "dish-chongqing" },
  { slug: "edamame-avocado-salad", category: "small", name: "Edamame Avocado Salad", description: "Avocado sliced thin and fanned over edamame, citrus dressing.", price: 420, jain: true, image: "dish-edamame" },
  { slug: "truffle-fries", category: "small", name: "Truffle Fries", description: "Shoestring fries, truffle oil, parmesan.", price: 340, jain: true },

  // Teppanyaki & Asian
  { slug: "miso-ramen", category: "teppanyaki", name: "Miso Ramen", description: "Mushroom-miso broth, hand-pulled noodles, soft-set tofu, corn, nori.", price: 520, signature: true },
  { slug: "teppan-tofu-greens", category: "teppanyaki", name: "Teppan Tofu & Greens", description: "Seared on the iron with sesame, ginger and soy butter.", price: 520, jain: true },
  { slug: "teppan-paneer-steak", category: "teppanyaki", name: "Teppan Paneer Steak", description: "Thick-cut paneer, black pepper glaze, garlic rice.", price: 560 },
  { slug: "dan-dan-noodles", category: "teppanyaki", name: "Dan Dan Noodles", description: "Sesame, chilli oil and crushed peanuts.", price: 480 },
  { slug: "thai-green-curry", category: "teppanyaki", name: "Thai Green Curry & Rice", description: "Coconut, basil, vegetables, jasmine rice.", price: 520, jain: true },

  // North Indian & Continental
  { slug: "dal-makhani", category: "mains", name: "Dal Makhani", description: "Black lentils simmered overnight, finished with cream and butter.", price: 440, signature: true },
  { slug: "paneer-lababdar", category: "mains", name: "Paneer Lababdar", description: "Paneer in a smoky tomato-cashew gravy.", price: 520 },
  { slug: "wild-mushroom-risotto", category: "mains", name: "Wild Mushroom Risotto", description: "Arborio, porcini, parmesan, thyme butter.", price: 560 },
  { slug: "penne-arrabbiata", category: "mains", name: "Penne Arrabbiata", description: "San Marzano tomato, chilli, basil.", price: 460, jain: true },
  { slug: "wood-fired-pesto-pizza", category: "mains", name: "Wood-fired Pesto Pizza", description: "From the Eden oven: basil pesto, burrata, blistered crust.", price: 520, jain: true, signature: true },

  // Desserts
  { slug: "kesariya-jalebi", category: "desserts", name: "Kesariya Jalebi", description: "Saffron-kissed and syrup-soaked, served warm.", price: 280, jain: true },
  { slug: "basque-cheesecake", category: "desserts", name: "Basque Cheesecake", description: "Burnt top, creamy centre, berry compote.", price: 380, jain: true, signature: true },
  { slug: "nolen-gur-brownie", category: "desserts", name: "Nolen Gur Brownie", description: "Winter date-palm jaggery brownie, vanilla gelato.", price: 360, jain: true },
  { slug: "mishti-doi-panna-cotta", category: "desserts", name: "Mishti Doi Panna Cotta", description: "Set mishti doi, caramelised jaggery, crushed biscuit.", price: 340, jain: true, signature: true },
  { slug: "tiramisu", category: "desserts", name: "Tiramisu", description: "Espresso-soaked savoiardi, mascarpone, cocoa.", price: 380, jain: true, soldOut: true },
];

export async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await query("INSERT INTO settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING", [key, JSON.stringify(value)]);
  }
}

export async function seedMenu() {
  let order = 0;
  const perCat: Record<string, number> = {};
  for (const it of MENU_SEED) {
    perCat[it.category] = (perCat[it.category] ?? 0) + 10;
    order = perCat[it.category];
    await query(
      `INSERT INTO menu_items (slug, category, name, description, price_inr, veg, jain, signature, sold_out, is_sample, image, sort_order)
       VALUES ($1,$2,$3,$4,$5,true,$6,$7,$8,true,$9,$10)
       ON CONFLICT (slug) DO NOTHING`,
      [it.slug, it.category, it.name, it.description, it.price, it.jain ?? false, it.signature ?? false, it.soldOut ?? false,
        it.image ? `/media/img/${it.image}.webp` : null, order],
    );
  }
}

type Demo = [offsetDays: number, slot: string, zone: string, party: number, name: string, phone: string, status: string, jain: boolean, occasions: string[], notes: string];

const DEMO_RESERVATIONS: Demo[] = [
  [0, "08:00", "glasshouse", 2, "Ananya Sen", "+919830011201", "completed", false, ["work_coffee"], ""],
  [0, "09:30", "courtyard", 4, "Rohit Bhattacharya", "+919830011202", "completed", false, [], "Prefers a shaded table"],
  [0, "12:30", "glasshouse", 6, "Mehta family", "+919830011203", "confirmed", true, [], "Grandmother is Jain, no onion or garlic in any dish please"],
  [0, "13:00", "indoor", 2, "Debjani Roy", "+919830011204", "confirmed", false, [], ""],
  [0, "13:30", "courtyard", 3, "Sourav Ghosh", "+919830011205", "pending", false, [], ""],
  [0, "16:30", "glasshouse", 2, "Tanvi Agarwal", "+919830011206", "pending", true, ["work_coffee"], "Jain, laptop table near a socket"],
  [0, "19:00", "indoor", 2, "Arjun & Meera", "+919830011207", "confirmed", false, ["date_night"], "Corner table if possible"],
  [0, "19:30", "glasshouse", 4, "Priyanka Das", "+919830011208", "confirmed", false, ["celebration"], "Birthday, will bring a cake"],
  [0, "20:00", "courtyard", 8, "Sector V Product Team", "+919830011209", "pending", false, [], "Team dinner, one Jain guest"],
  [0, "20:30", "indoor", 2, "Kabir Malhotra", "+919830011210", "pending", false, ["date_night"], ""],
  [0, "21:00", "glasshouse", 5, "Nandini Basu", "+919830011211", "confirmed", true, [], "Jain / no onion-garlic for two guests"],
  [0, "21:30", "courtyard", 2, "Imran Khan", "+919830011212", "no_show", false, [], ""],
  [1, "10:00", "glasshouse", 2, "Shreya Dutta", "+919830011213", "confirmed", false, ["work_coffee"], ""],
  [1, "20:00", "indoor", 6, "Chatterjee family", "+919830011214", "pending", true, ["celebration"], "Anniversary, Jain menu"],
  [2, "19:30", "glasshouse", 10, "Ritwik Sarkar", "+919830011215", "pending", false, ["celebration"], ""],
];

export async function seedDemoReservations(now: Date = new Date()) {
  const today = istNow(now).date;
  await query("DELETE FROM reservations WHERE code LIKE 'DEMO-%'");
  let n = 0;
  for (const [off, slot, zone, party, name, phone, status, jain, occasions, notes] of DEMO_RESERVATIONS) {
    n++;
    await query(
      `INSERT INTO reservations (code, name, phone, date, slot, party_size, zone, jain, occasions, notes, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::text[],$10,$11)`,
      [`DEMO-${String(n).padStart(2, "0")}`, name, phone, addDays(today, off), slot, party, zone, jain, occasions, notes, status],
    );
  }
}

export async function seedDemoEvents() {
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM event_inquiries");
  if (n > 0) return;
  const rows: [string, string, string | null, string, number, string, string, string, string][] = [
    ["Aditi Kapoor", "+919830022301", "Cognizant, Sector V", "sector_v_lunch", 24, "Team lunch for a project wrap, vegetarian only.", "new", "none", ""],
    ["Rahul Jaiswal", "+919830022302", null, "glasshouse_dinner", 16, "Anniversary dinner for family, Glasshouse if possible.", "contacted", "demo_paid", "DEMO-482913"],
    ["Sneha Mukherjee", "+919830022303", null, "birthday", 12, "30th birthday, we'll bring our own cake.", "new", "none", ""],
  ];
  for (const [name, phone, company, type, guests, message, status, dep, ref] of rows) {
    await query(
      `INSERT INTO event_inquiries (name, phone, company, event_type, guests, message, status, deposit_status, deposit_amount, deposit_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [name, phone, company, type, guests, message, status, dep, dep === "none" ? 0 : DEFAULT_SETTINGS.depositAmount, ref || null],
    );
  }
}

export async function seedAll(now: Date = new Date()) {
  await seedSettings();
  await seedMenu();
  await seedDemoReservations(now);
  await seedDemoEvents();
}
