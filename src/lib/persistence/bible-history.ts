import { desc, eq } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface BibleVersion {
  id: string;
  path: string;
  content: string;
  editedBy: string | null;
  editReason: string | null;
  createdAt: string;
}

export async function recordBibleEdit(opts: {
  path: string;
  content: string;
  editedBy?: string;
  editReason?: string;
}): Promise<void> {
  const db = getDb();
  if (!db) return; // bible history is DB-only — disk mode doesn't track versions
  await db.insert(schema.bibleHistory).values({
    path: opts.path,
    content: opts.content,
    editedBy: opts.editedBy ?? "anonymous",
    editReason: opts.editReason ?? null,
  });
}

export async function listBibleVersions(path: string): Promise<BibleVersion[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.bibleHistory)
    .where(eq(schema.bibleHistory.path, path))
    .orderBy(desc(schema.bibleHistory.createdAt))
    .limit(50);
  return rows.map((r) => ({
    id: r.id,
    path: r.path,
    content: r.content,
    editedBy: r.editedBy ?? null,
    editReason: r.editReason ?? null,
    createdAt: r.createdAt.toISOString(),
  }));
}
