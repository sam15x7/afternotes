import { databaseUrl, getDb, migrate } from "../src/lib/db";

async function main() {
  await migrate();
  console.log(databaseUrl() ? "Schema applied to Neon." : "Schema applied to local PGlite (.data/pglite).");
  await (await getDb()).close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
