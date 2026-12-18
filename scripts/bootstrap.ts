// Runs during `vercel-build`: applies the schema and inserts the starter menu + settings
// (never demo reservations/events). Idempotent. Skipped when DATABASE_URL is absent.
import { databaseUrl, getDb, migrate } from "../src/lib/db";
import { seedMenu, seedSettings } from "../src/lib/seed";

async function main() {
  if (!databaseUrl()) {
    console.log("bootstrap: DATABASE_URL not set, skipping database setup.");
    return;
  }
  await migrate();
  await seedSettings();
  await seedMenu();
  console.log("bootstrap: schema applied, settings + starter menu in place.");
  await (await getDb()).close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
