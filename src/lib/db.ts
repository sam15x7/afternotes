/**
 * One tiny SQL layer, two engines:
 *   • DATABASE_URL set  → Neon Postgres (serverless driver, pooled)
 *   • otherwise         → PGlite, a real Postgres compiled to WASM, persisted in .data/
 *                          (or in memory when PGLITE_DIR=memory://, used by the tests)
 * Both speak the same SQL and `$1` placeholders, so the app code never branches.
 */
import fs from "node:fs";
import path from "node:path";

export type Row = Record<string, unknown>;
export interface Queryable {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}
export interface Db extends Queryable {
  /** Runs fn inside BEGIN/COMMIT on a single connection; rolls back if fn throws. */
  tx<R>(fn: (q: Queryable) => Promise<R>): Promise<R>;
  close(): Promise<void>;
}

const schemaSql = () => fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");

async function createNeon(url: string): Promise<Db> {
  const { Pool, neonConfig } = await import("@neondatabase/serverless");
  if (typeof WebSocket === "undefined") {
    const ws = (await import("ws")).default;
    neonConfig.webSocketConstructor = ws as unknown as typeof WebSocket;
  }
  const pool = new Pool({ connectionString: url, max: 5 });
  return {
    async query<T extends Row>(sql: string, params: unknown[] = []) {
      const res = await pool.query(sql, params);
      return res.rows as T[];
    },
    async tx<R>(fn: (q: Queryable) => Promise<R>) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const out = await fn({
          async query<T extends Row>(sql: string, params: unknown[] = []) {
            return (await client.query(sql, params)).rows as T[];
          },
        });
        await client.query("COMMIT");
        return out;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function createPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  const inMemory = dir.startsWith("memory://");
  if (!inMemory) fs.mkdirSync(path.dirname(dir), { recursive: true });
  const pg = new PGlite(inMemory ? undefined : dir);
  await pg.waitReady;
  await pg.exec(schemaSql());
  return {
    async query<T extends Row>(sql: string, params: unknown[] = []) {
      return (await pg.query<T>(sql, params)).rows;
    },
    async tx<R>(fn: (q: Queryable) => Promise<R>) {
      return pg.transaction(async (t) =>
        fn({
          async query<T extends Row>(sql: string, params: unknown[] = []) {
            return (await t.query<T>(sql, params)).rows;
          },
        }),
      );
    },
    close: () => pg.close(),
  };
}

const g = globalThis as unknown as { __afternotesDb?: Promise<Db> };

/** The Neon/Vercel integration sets DATABASE_URL (and POSTGRES_URL); either works. */
export function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim() || undefined;
}

export function getDb(): Promise<Db> {
  if (!g.__afternotesDb) {
    const url = databaseUrl();
    if (url) g.__afternotesDb = createNeon(url);
    else if (process.env.VERCEL) {
      throw new Error("DATABASE_URL is not set. Add your Neon connection string in the Vercel project settings.");
    } else g.__afternotesDb = createPglite();
  }
  return g.__afternotesDb;
}

/** Test helper: drop the cached connection (after close). */
export function resetDbForTests() {
  g.__afternotesDb = undefined;
}

export async function query<T extends Row = Row>(sql: string, params?: unknown[]) {
  return (await getDb()).query<T>(sql, params);
}
export async function tx<R>(fn: (q: Queryable) => Promise<R>) {
  return (await getDb()).tx(fn);
}

/** Applies db/schema.sql to whichever database DATABASE_URL points at (used by `npm run db:migrate`). */
export async function migrate() {
  const db = await getDb();
  await db.query("SELECT 1");
  if (process.env.DATABASE_URL?.trim()) {
    // Neon's driver runs one statement per call, so split the file.
    for (const stmt of schemaSql().split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) {
      await db.query(stmt);
    }
  }
}
