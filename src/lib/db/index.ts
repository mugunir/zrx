import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

let pool: Pool | undefined;
let db: NeonDatabase<typeof schema> | undefined;

/**
 * Lazily create the Drizzle client so builds don't require DATABASE_URL.
 * Uses the pooled WebSocket driver (not neon-http) because the order engine
 * needs real interactive transactions with row locks.
 */
export function getDb() {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    pool = new Pool({ connectionString: url });
    db = drizzle({ client: pool, schema });
  }
  return db;
}

export function getPool() {
  getDb();
  return pool!;
}

export { schema };
