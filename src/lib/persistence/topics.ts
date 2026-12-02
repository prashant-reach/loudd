import { hostSlugs } from "@/config/channel";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { desc, eq, inArray } from "drizzle-orm";

import { getDb, schema } from "@/db/client";
import type { HostSlug, Mode } from "@/agents/shared/types";

const TOPICS_DISK_ROOT = join(process.cwd(), "generated", "topics");

export type TopicStatus = "inbox" | "later" | "approved" | "rejected" | "in_progress" | "completed";

/** Which content lane a topic belongs to. Drives the deliberate inbox mix (not all news). */
export type ContentType = "news" | "evergreen" | "series" | "seasonal" | "cultural";

export interface TopicSource {
  source: string;
  title: string;
  url?: string;
  engagementNote?: string;
}

export interface StoredTopic {
  id: string;
  title: string;
  summary: string;
  viewerWorry: string;
  suggestedHost: HostSlug;
  suggestedIp: string;
  suggestedFormat: string;
  suggestedMode: Mode;
  score: number;
  scoreReason: string;
  /** Cited research signals — what inspired this candidate. */
  sources: TopicSource[];
  /** Why this is worth doing now. */
  whatWorks: string;
  /** Content lane — defaults to "evergreen" for older/manual topics with no value stored. */
  contentType: ContentType;
  /** Series slug when contentType === "series" (e.g. "money-if"). */
  seriesKey?: string;
  /** Installment label when part of a series (e.g. "Salary < ₹50k"). */
  seriesPart?: string;
  /** Team's steer on the angle for this topic — flows to the scriptwriter as notes. */
  direction?: string;
  status: TopicStatus;
  /** Where the topic came from (e.g., "researcher" / "manual" / "researcher+context"). */
  source: string;
  createdAt: string;
}

function diskDir() {
  if (!existsSync(TOPICS_DISK_ROOT)) mkdirSync(TOPICS_DISK_ROOT, { recursive: true });
  return TOPICS_DISK_ROOT;
}

function mapRow(row: typeof schema.topics.$inferSelect): StoredTopic {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary ?? "",
    viewerWorry: row.notes ?? "",
    suggestedHost: (row.suggestedHost ?? hostSlugs()[0]) as HostSlug,
    suggestedIp: row.suggestedIp ?? "",
    suggestedFormat: row.suggestedFormat ?? "",
    suggestedMode: (row.suggestedMode ?? "narrative") as Mode,
    score: row.score ?? 0,
    scoreReason: row.scoreReason ?? "",
    sources: ((row.sources as TopicSource[] | null) ?? []),
    whatWorks: row.whatWorks ?? "",
    contentType: (row.contentType as ContentType | null) ?? "evergreen",
    seriesKey: row.seriesKey ?? undefined,
    seriesPart: row.seriesPart ?? undefined,
    direction: row.direction ?? undefined,
    status: row.status as TopicStatus,
    source: row.source ?? "manual",
    createdAt: row.createdAt.toISOString(),
  };
}

export async function saveTopic(
  t: Omit<StoredTopic, "id" | "createdAt" | "status"> & { status?: TopicStatus },
): Promise<StoredTopic> {
  const db = getDb();
  if (db) {
    const [row] = await db
      .insert(schema.topics)
      .values({
        title: t.title,
        summary: t.summary,
        source: t.source,
        score: t.score,
        scoreReason: t.scoreReason,
        suggestedHost: t.suggestedHost,
        suggestedIp: t.suggestedIp,
        suggestedFormat: t.suggestedFormat,
        suggestedMode: t.suggestedMode,
        status: t.status ?? "inbox",
        notes: t.viewerWorry,
        sources: t.sources ?? [],
        whatWorks: t.whatWorks,
        contentType: t.contentType ?? "evergreen",
        seriesKey: t.seriesKey ?? null,
        seriesPart: t.seriesPart ?? null,
        direction: t.direction ?? null,
      })
      .returning();
    if (!row) throw new Error("Failed to insert topic");
    return mapRow(row);
  }

  diskDir();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const stored: StoredTopic = {
    ...t,
    id,
    createdAt: new Date().toISOString(),
    status: t.status ?? "inbox",
    sources: t.sources ?? [],
    whatWorks: t.whatWorks ?? "",
    contentType: t.contentType ?? "evergreen",
    seriesKey: t.seriesKey,
    seriesPart: t.seriesPart,
    direction: t.direction,
  };
  writeFileSync(join(TOPICS_DISK_ROOT, `${id}.json`), JSON.stringify(stored, null, 2));
  return stored;
}

export async function listTopics(status?: TopicStatus): Promise<StoredTopic[]> {
  const db = getDb();
  if (db) {
    const rows = status
      ? await db
          .select()
          .from(schema.topics)
          .where(eq(schema.topics.status, status))
          .orderBy(desc(schema.topics.score), desc(schema.topics.createdAt))
      : await db.select().from(schema.topics).orderBy(desc(schema.topics.score), desc(schema.topics.createdAt));
    return rows.map(mapRow);
  }

  if (!existsSync(TOPICS_DISK_ROOT)) return [];
  const out: StoredTopic[] = [];
  for (const file of readdirSync(TOPICS_DISK_ROOT)) {
    if (!file.endsWith(".json")) continue;
    try {
      const t = JSON.parse(readFileSync(join(TOPICS_DISK_ROOT, file), "utf-8")) as StoredTopic;
      if (!status || t.status === status) out.push(t);
    } catch {
      /* skip */
    }
  }
  return out.sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt));
}

/**
 * Recent topic titles across all statuses — fed to the Researcher so it stops
 * regenerating worries that already exist (the "first salary" topic appeared 6x).
 */
export async function listTopicTitles(limit = 250): Promise<string[]> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select({ title: schema.topics.title })
      .from(schema.topics)
      .orderBy(desc(schema.topics.createdAt))
      .limit(limit);
    return rows.map((r) => r.title);
  }
  const all = await listTopics();
  return all.slice(0, limit).map((t) => t.title);
}

/**
 * Recent topic titles filtered to a set of statuses — the raw material for the
 * Researcher's "taste calibration" (what the team APPROVED vs what they REJECTED),
 * so each run drifts toward the kind of topic that actually gets greenlit.
 */
export async function recentTitlesByStatus(statuses: TopicStatus[], limit = 25): Promise<string[]> {
  if (statuses.length === 0) return [];
  const db = getDb();
  if (db) {
    const rows = await db
      .select({ title: schema.topics.title })
      .from(schema.topics)
      .where(inArray(schema.topics.status, statuses))
      .orderBy(desc(schema.topics.createdAt))
      .limit(limit);
    return rows.map((r) => r.title);
  }
  const all = await listTopics();
  return all
    .filter((t) => statuses.includes(t.status))
    .slice(0, limit)
    .map((t) => t.title);
}

export async function getTopic(id: string): Promise<StoredTopic | null> {
  const db = getDb();
  if (db) {
    const [row] = await db.select().from(schema.topics).where(eq(schema.topics.id, id)).limit(1);
    if (!row) return null;
    return mapRow(row);
  }
  const file = join(TOPICS_DISK_ROOT, `${id}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf-8")) as StoredTopic;
}

export async function updateTopicStatus(id: string, status: TopicStatus): Promise<StoredTopic | null> {
  const db = getDb();
  if (db) {
    const [row] = await db
      .update(schema.topics)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.topics.id, id))
      .returning();
    if (!row) return null;
    return getTopic(id);
  }
  const t = await getTopic(id);
  if (!t) return null;
  t.status = status;
  writeFileSync(join(TOPICS_DISK_ROOT, `${id}.json`), JSON.stringify(t, null, 2));
  return t;
}

/**
 * Move many topics to a new status in one shot (bulk dismiss / approve from the inbox).
 * Returns the number of topics updated.
 */
export async function bulkUpdateTopicStatus(ids: string[], status: TopicStatus): Promise<number> {
  if (ids.length === 0) return 0;
  const db = getDb();
  if (db) {
    const updated = await db
      .update(schema.topics)
      .set({ status, updatedAt: new Date() })
      .where(inArray(schema.topics.id, ids))
      .returning({ id: schema.topics.id });
    return updated.length;
  }
  let count = 0;
  for (const id of ids) {
    const t = await getTopic(id);
    if (!t) continue;
    t.status = status;
    writeFileSync(join(TOPICS_DISK_ROOT, `${id}.json`), JSON.stringify(t, null, 2));
    count++;
  }
  return count;
}

/** Update the team's "direction" steer for a topic (the angle hint for the scriptwriter). */
export async function updateTopicDirection(id: string, direction: string): Promise<StoredTopic | null> {
  const db = getDb();
  if (db) {
    const [row] = await db
      .update(schema.topics)
      .set({ direction: direction || null, updatedAt: new Date() })
      .where(eq(schema.topics.id, id))
      .returning();
    if (!row) return null;
    return getTopic(id);
  }
  const t = await getTopic(id);
  if (!t) return null;
  t.direction = direction || undefined;
  writeFileSync(join(TOPICS_DISK_ROOT, `${id}.json`), JSON.stringify(t, null, 2));
  return t;
}

export async function deleteTopic(id: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    const deleted = await db.delete(schema.topics).where(eq(schema.topics.id, id)).returning({ id: schema.topics.id });
    return deleted.length > 0;
  }
  const file = join(TOPICS_DISK_ROOT, `${id}.json`);
  if (!existsSync(file)) return false;
  unlinkSync(file);
  return true;
}
