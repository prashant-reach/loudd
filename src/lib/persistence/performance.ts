import { and, desc, gte, sql } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface PerformanceSnapshotInput {
  postId: string;
  views?: number;
  reach?: number;
  impressions?: number;
  saves?: number;
  shares?: number;
  comments?: number;
  likes?: number;
  followsFromPost?: number;
  avgWatchSeconds?: number;
  retentionCurve?: Record<string, number>;
}

export async function savePerformanceSnapshot(input: PerformanceSnapshotInput): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.insert(schema.performanceSnapshots).values({
    postId: input.postId,
    views: input.views,
    reach: input.reach,
    impressions: input.impressions,
    saves: input.saves,
    shares: input.shares,
    comments: input.comments,
    likes: input.likes,
    followsFromPost: input.followsFromPost,
    avgWatchSeconds: input.avgWatchSeconds,
    retentionCurve: input.retentionCurve ?? null,
  });
}

export async function listRecentPublished(days = 7): Promise<Array<{ postId: string; scriptId: string; topicTitle: string; host: string; ipSlug: string; formatSlug: string; mode: string; publishedAt: Date; igPostId: string | null }>> {
  const db = getDb();
  if (!db) return [];
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      postId: schema.posts.id,
      scriptId: schema.posts.scriptId,
      publishedAt: schema.posts.publishedAt,
      igPostId: schema.posts.igPostId,
      topicTitle: schema.scripts.topicTitle,
      host: schema.scripts.host,
      ipSlug: schema.scripts.ipSlug,
      formatSlug: schema.scripts.formatSlug,
      mode: schema.scripts.mode,
    })
    .from(schema.posts)
    .innerJoin(schema.scripts, sql`${schema.posts.scriptId} = ${schema.scripts.id}`)
    .where(and(sql`${schema.posts.status} = 'published'`, gte(schema.posts.publishedAt, since)));

  return rows
    .filter((r) => r.publishedAt !== null)
    .map((r) => ({
      postId: r.postId,
      scriptId: r.scriptId,
      topicTitle: r.topicTitle,
      host: r.host,
      ipSlug: r.ipSlug,
      formatSlug: r.formatSlug,
      mode: r.mode,
      publishedAt: r.publishedAt!,
      igPostId: r.igPostId,
    }));
}

export async function latestSnapshotByPost(): Promise<Map<string, typeof schema.performanceSnapshots.$inferSelect>> {
  const db = getDb();
  if (!db) return new Map();
  // Get each post's most-recent snapshot
  const rows = await db
    .select()
    .from(schema.performanceSnapshots)
    .orderBy(desc(schema.performanceSnapshots.snapshotAt))
    .limit(2000);
  const map = new Map<string, typeof schema.performanceSnapshots.$inferSelect>();
  for (const r of rows) {
    if (!map.has(r.postId)) map.set(r.postId, r);
  }
  return map;
}
