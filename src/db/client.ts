import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

let _db: ReturnType<typeof drizzle> | null = null;

/**
 * Lazy Drizzle client. Returns null if DATABASE_URL is not set — the rest of the system
 * (CLI, disk-based bundles) keeps working without a database. Pages/APIs that require
 * persistence check for null and degrade gracefully.
 */
export function getDb() {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const client = postgres(url, { max: 5 });
  _db = drizzle(client, { schema });
  return _db;
}

export { schema };
