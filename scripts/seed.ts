import { getDb, migrate } from "../src/lib/db";
import { seedAll } from "../src/lib/seed";

async function main() {
  await migrate();
  await seedAll();
  console.log("Seeded: settings, sample menu (pure vegetarian), demo reservations for today, demo event inquiries.");
  await (await getDb()).close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
