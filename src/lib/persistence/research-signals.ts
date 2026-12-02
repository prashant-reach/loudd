import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface ResearchSignalInput {
  source: string;
  sourceUrl?: string;
  title: string;
  summary?: string;
  publishedAt?: Date;
  score?: number;
  rawPayload?: Record<string, unknown>;
}

export interface ResearchSignal extends ResearchSignalInput {
  id: string;
  observedAt: Date;
  consumedByResearcher: boolean;
}

/** Save a batch of signals, de-duplicating by sourceUrl when present. */
export async function saveSignals(signals: ResearchSignalInput[]): Promise<number> {
  const db = getDb();
  if (!db || signals.length === 0) return 0;

  // Skip ones we already saw (by sourceUrl)
  const urls = signals.map((s) => s.sourceUrl).filter((u): u is string => Boolean(u));
  const existing = urls.length
    ? new Set(
        (
          await db
            .select({ sourceUrl: schema.researchSignals.sourceUrl })
            .from(schema.researchSignals)
            .where(inArray(schema.researchSignals.sourceUrl, urls))
        ).map((r) => r.sourceUrl),
      )
    : new Set<string>();

  const toInsert = signals.filter((s) => !s.sourceUrl || !existing.has(s.sourceUrl));
  if (toInsert.length === 0) return 0;

  await db.insert(schema.researchSignals).values(
    toInsert.map((s) => ({
      source: s.source,
      sourceUrl: s.sourceUrl ?? null,
      title: s.title,
      summary: s.summary ?? null,
      publishedAt: s.publishedAt ?? null,
      score: s.score ?? null,
      rawPayload: s.rawPayload ?? null,
    })),
  );
  return toInsert.length;
}

/** Fresh, unconsumed signals for the Researcher to pull from. */
export async function freshUnconsumedSignals(limit = 50): Promise<ResearchSignal[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.researchSignals)
    .where(eq(schema.researchSignals.consumedByResearcher, false))
    .orderBy(desc(schema.researchSignals.observedAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    source: r.source,
    sourceUrl: r.sourceUrl ?? undefined,
    title: r.title,
    summary: r.summary ?? undefined,
    publishedAt: r.publishedAt ?? undefined,
    observedAt: r.observedAt,
    score: r.score ?? undefined,
    rawPayload: r.rawPayload as Record<string, unknown> | undefined,
    consumedByResearcher: r.consumedByResearcher ?? false,
  }));
}

/**
 * SOURCE-BALANCED unconsumed signals: the newest `perCategory` from EACH of
 * reddit / youtube-comments / working (trends+yt-trending+ig+x) / news (RSS).
 *
 * A plain "newest N" fetch lets one source's burst dominate — e.g. the Railway
 * worker inserting 163 Reddit posts at once buried RSS/Trends/YouTube entirely,
 * so every generated topic came from Reddit. Balancing per source-category keeps
 * all lanes represented no matter how the inserts cluster in time.
 */
export async function balancedUnconsumedSignals(perCategory = 40): Promise<ResearchSignal[]> {
  const db = getDb();
  if (!db) return [];
  const result = await db.execute(sql`
    SELECT id, source, source_url, title, summary, published_at, observed_at, score, raw_payload, consumed_by_researcher
    FROM (
      SELECT *, row_number() OVER (
        PARTITION BY CASE
          WHEN source LIKE 'reddit-%' THEN 'reddit'
          WHEN source = 'youtube-comments' THEN 'yt-comments'
          WHEN source = 'youtube-finance-trending' OR source LIKE 'google-trends%'
               OR source LIKE 'instagram-%' OR source LIKE 'x-%' THEN 'working'
          ELSE 'news'
        END
        ORDER BY observed_at DESC
      ) AS rn
      FROM research_signals
      WHERE consumed_by_researcher = false
    ) t
    WHERE rn <= ${perCategory}
    ORDER BY observed_at DESC
  `);
  const rows = (Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows ?? []) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: r.id as string,
    source: r.source as string,
    sourceUrl: (r.source_url as string | null) ?? undefined,
    title: r.title as string,
    summary: (r.summary as string | null) ?? undefined,
    publishedAt: (r.published_at as Date | null) ?? undefined,
    observedAt: r.observed_at as Date,
    score: (r.score as number | null) ?? undefined,
    rawPayload: (r.raw_payload as Record<string, unknown> | null) ?? undefined,
    consumedByResearcher: (r.consumed_by_researcher as boolean | null) ?? false,
  }));
}

export async function markSignalsConsumed(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = getDb();
  if (!db) return;
  await db
    .update(schema.researchSignals)
    .set({ consumedByResearcher: true })
    .where(inArray(schema.researchSignals.id, ids));
}

export async function recentSignalsBySource(): Promise<Array<{ source: string; count: number; lastSeen: Date | null }>> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select({
      source: schema.researchSignals.source,
      count: sql<number>`count(*)::int`,
      lastSeen: sql<Date>`max(${schema.researchSignals.observedAt})`,
    })
    .from(schema.researchSignals)
    .groupBy(schema.researchSignals.source);
  return rows.map((r) => ({ source: r.source, count: r.count, lastSeen: r.lastSeen ?? null }));
}
