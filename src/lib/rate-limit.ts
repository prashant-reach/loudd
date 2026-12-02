import { sql } from "drizzle-orm";

import { getDb } from "@/db/client";

/**
 * Window-based rate limit using Postgres. Lightweight — doesn't need Redis/Upstash.
 *
 * Each call increments a counter row for (key, window-bucket). If the count in the
 * current window exceeds `limit`, returns { ok: false, retryAfter }.
 *
 * Buckets are 1-minute or 1-hour windows depending on the configured period.
 * Old buckets get garbage-collected on each call (simple cleanup).
 */

const TABLE = "rate_limits";

let initialized = false;

async function ensureTable() {
  if (initialized) return;
  const db = getDb();
  if (!db) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ${sql.raw(TABLE)} (
      key text NOT NULL,
      bucket bigint NOT NULL,
      hits int NOT NULL DEFAULT 1,
      PRIMARY KEY (key, bucket)
    );
    CREATE INDEX IF NOT EXISTS rate_limits_bucket_idx ON ${sql.raw(TABLE)} (bucket);
    ALTER TABLE ${sql.raw(TABLE)} ENABLE ROW LEVEL SECURITY;
  `);
  initialized = true;
}

export interface RateLimitOpts {
  /** Stable identifier — e.g. `user:abc@example.com:generate` or `ip:1.2.3.4:generate` */
  key: string;
  /** Max hits in the window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

export interface RateLimitResult {
  ok: boolean;
  hits: number;
  limit: number;
  retryAfterSeconds?: number;
}

export async function rateLimit(opts: RateLimitOpts): Promise<RateLimitResult> {
  const db = getDb();
  if (!db) return { ok: true, hits: 0, limit: opts.limit };
  await ensureTable();

  const now = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(now / opts.windowSeconds) * opts.windowSeconds;

  // Atomic upsert + count
  const result = await db.execute(sql`
    INSERT INTO ${sql.raw(TABLE)} (key, bucket, hits)
    VALUES (${opts.key}, ${bucket}, 1)
    ON CONFLICT (key, bucket) DO UPDATE SET hits = ${sql.raw(TABLE)}.hits + 1
    RETURNING hits
  `);

  const row = (result as unknown as { rows?: Array<{ hits: number }> }).rows?.[0];
  const hits = row?.hits ?? 1;

  // Best-effort GC: prune buckets older than 1 hour past window
  if (Math.random() < 0.01) {
    const oldestKeep = bucket - opts.windowSeconds * 3;
    await db.execute(sql`DELETE FROM ${sql.raw(TABLE)} WHERE bucket < ${oldestKeep}`).catch(() => {});
  }

  if (hits > opts.limit) {
    return {
      ok: false,
      hits,
      limit: opts.limit,
      retryAfterSeconds: bucket + opts.windowSeconds - now,
    };
  }
  return { ok: true, hits, limit: opts.limit };
}

/**
 * Derive a stable rate-limit key from a request:
 *   1. Authenticated user email (preferred)
 *   2. x-forwarded-for first IP
 *   3. 'anon'
 */
export function rateLimitKey(req: Request, suffix: string, email?: string | null): string {
  if (email) return `u:${email}:${suffix}`;
  const xff = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "";
  const ip = xff.split(",")[0].trim() || "anon";
  return `ip:${ip}:${suffix}`;
}
