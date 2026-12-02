import { and, desc, eq, lte, sql } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface PostRow {
  id: string;
  scriptId: string;
  status: string;
  scheduledFor: Date | null;
  publishedAt: Date | null;
  videoAssetUrl: string | null;
  coverAssetUrl: string | null;
  videoUploadedAt: Date | null;
  cutApprovedAt: Date | null;
  cutApprovedBy: string | null;
  igPostId: string | null;
  publishAttempts: number;
  publishError: string | null;
}

function map(r: typeof schema.posts.$inferSelect): PostRow {
  return {
    id: r.id,
    scriptId: r.scriptId,
    status: r.status,
    scheduledFor: r.scheduledFor,
    publishedAt: r.publishedAt,
    videoAssetUrl: r.videoAssetUrl,
    coverAssetUrl: r.coverAssetUrl,
    videoUploadedAt: r.videoUploadedAt,
    cutApprovedAt: r.cutApprovedAt,
    cutApprovedBy: r.cutApprovedBy,
    igPostId: r.igPostId,
    publishAttempts: r.publishAttempts ?? 0,
    publishError: r.publishError,
  };
}

export async function getPostForScript(scriptId: string): Promise<PostRow | null> {
  const db = getDb();
  if (!db) return null;
  const [row] = await db.select().from(schema.posts).where(eq(schema.posts.scriptId, scriptId)).limit(1);
  return row ? map(row) : null;
}

export async function attachVideoAsset(opts: {
  scriptId: string;
  videoAssetUrl: string;
  uploadedBy?: string;
}): Promise<PostRow | null> {
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .update(schema.posts)
    .set({
      videoAssetUrl: opts.videoAssetUrl,
      videoUploadedAt: new Date(),
      videoUploadedBy: opts.uploadedBy ?? "editor",
      status: "review_needed",
      updatedAt: new Date(),
    })
    .where(eq(schema.posts.scriptId, opts.scriptId))
    .returning();
  return row ? map(row) : null;
}

export async function approveCut(opts: {
  scriptId: string;
  approvedBy?: string;
}): Promise<PostRow | null> {
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .update(schema.posts)
    .set({
      cutApprovedAt: new Date(),
      cutApprovedBy: opts.approvedBy ?? "team",
      status: "ready",
      updatedAt: new Date(),
    })
    .where(eq(schema.posts.scriptId, opts.scriptId))
    .returning();
  return row ? map(row) : null;
}

export async function schedulePost(opts: {
  scriptId: string;
  scheduledFor: Date;
  scheduledBy?: string;
}): Promise<PostRow | null> {
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .update(schema.posts)
    .set({
      scheduledFor: opts.scheduledFor,
      scheduledBy: opts.scheduledBy ?? "team",
      status: "scheduled",
      updatedAt: new Date(),
    })
    .where(eq(schema.posts.scriptId, opts.scriptId))
    .returning();
  return row ? map(row) : null;
}

export async function listDuePosts(now = new Date()): Promise<PostRow[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.posts)
    .where(and(eq(schema.posts.status, "scheduled"), lte(schema.posts.scheduledFor, now)));
  return rows.map(map);
}

export async function markPublished(opts: {
  postId: string;
  igPostId: string;
  igMediaContainerId?: string;
}): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db
    .update(schema.posts)
    .set({
      status: "published",
      igPostId: opts.igPostId,
      igMediaContainerId: opts.igMediaContainerId,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.posts.id, opts.postId));
}

export async function markPublishFailed(opts: { postId: string; error: string }): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db
    .update(schema.posts)
    .set({
      publishError: opts.error,
      publishAttempts: sql`${schema.posts.publishAttempts} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(schema.posts.id, opts.postId));
}

export async function listPostsByStatus(status: string, limit = 200): Promise<Array<PostRow & { script: { topicTitle: string; host: string; ipSlug: string } }>> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select({
      post: schema.posts,
      script: {
        topicTitle: schema.scripts.topicTitle,
        host: schema.scripts.host,
        ipSlug: schema.scripts.ipSlug,
      },
    })
    .from(schema.posts)
    .innerJoin(schema.scripts, eq(schema.posts.scriptId, schema.scripts.id))
    .where(eq(schema.posts.status, status as never))
    .orderBy(desc(schema.posts.updatedAt))
    .limit(limit);
  return rows.map((r) => ({ ...map(r.post), script: r.script }));
}
