import { desc, eq } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface CronRunRecord {
  id: string;
  route: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  error: string | null;
  payload: unknown;
}

export async function startCronRun(route: string): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .insert(schema.cronRuns)
    .values({ route, status: "running" })
    .returning({ id: schema.cronRuns.id });
  return row?.id ?? null;
}

export async function finishCronRun(opts: {
  id: string | null;
  status: "ok" | "error";
  error?: string;
  payload?: Record<string, unknown>;
}): Promise<void> {
  if (!opts.id) return;
  const db = getDb();
  if (!db) return;
  const now = new Date();
  const [run] = await db.select().from(schema.cronRuns).where(eq(schema.cronRuns.id, opts.id)).limit(1);
  const duration = run ? now.getTime() - run.startedAt.getTime() : null;
  await db
    .update(schema.cronRuns)
    .set({
      status: opts.status,
      completedAt: now,
      durationMs: duration,
      error: opts.error ?? null,
      payload: opts.payload ?? null,
    })
    .where(eq(schema.cronRuns.id, opts.id));
}

export async function listCronRuns(route?: string, limit = 50): Promise<CronRunRecord[]> {
  const db = getDb();
  if (!db) return [];
  const q = route
    ? db.select().from(schema.cronRuns).where(eq(schema.cronRuns.route, route)).orderBy(desc(schema.cronRuns.startedAt)).limit(limit)
    : db.select().from(schema.cronRuns).orderBy(desc(schema.cronRuns.startedAt)).limit(limit);
  const rows = await q;
  return rows.map((r) => ({
    id: r.id,
    route: r.route,
    status: r.status,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    durationMs: r.durationMs,
    error: r.error,
    payload: r.payload,
  }));
}

export async function withCronRun<T>(route: string, fn: () => Promise<{ result: T; payload?: Record<string, unknown> }>): Promise<T> {
  const id = await startCronRun(route);
  try {
    const { result, payload } = await fn();
    await finishCronRun({ id, status: "ok", payload });
    return result;
  } catch (err) {
    await finishCronRun({
      id,
      status: "error",
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
