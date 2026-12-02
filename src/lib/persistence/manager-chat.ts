import { asc, eq } from "drizzle-orm";

import { getDb, schema } from "@/db/client";

export interface PersistedMessage {
  id: string;
  threadId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export async function saveMessage(opts: {
  threadId: string;
  role: "user" | "assistant";
  content: string;
}): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.insert(schema.managerMessages).values({
    threadId: opts.threadId,
    role: opts.role,
    content: opts.content,
  });
}

export async function loadThread(threadId: string): Promise<PersistedMessage[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.managerMessages)
    .where(eq(schema.managerMessages.threadId, threadId))
    .orderBy(asc(schema.managerMessages.createdAt));
  return rows.map((r) => ({
    id: r.id,
    threadId: r.threadId,
    role: r.role as "user" | "assistant",
    content: r.content,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function listThreads(): Promise<Array<{ threadId: string; lastAt: string; messageCount: number }>> {
  const db = getDb();
  if (!db) return [];
  const rows = await db.select().from(schema.managerMessages).orderBy(asc(schema.managerMessages.createdAt));
  const byThread = new Map<string, { threadId: string; lastAt: string; messageCount: number }>();
  for (const r of rows) {
    const existing = byThread.get(r.threadId);
    if (existing) {
      existing.lastAt = r.createdAt.toISOString();
      existing.messageCount++;
    } else {
      byThread.set(r.threadId, { threadId: r.threadId, lastAt: r.createdAt.toISOString(), messageCount: 1 });
    }
  }
  return Array.from(byThread.values()).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}
