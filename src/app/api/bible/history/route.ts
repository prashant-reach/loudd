import { existsSync, writeFileSync } from "node:fs";
import { join, normalize, relative } from "node:path";

import { NextResponse } from "next/server";
import { z } from "zod";

import { listBibleVersions, recordBibleEdit } from "@/lib/persistence/bible-history";

const BIBLE_ROOT = join(process.cwd(), "bible");

function resolveBiblePath(rel: string): string | null {
  const full = normalize(join(BIBLE_ROOT, rel));
  if (!full.startsWith(BIBLE_ROOT + "/") && full !== BIBLE_ROOT) return null;
  const r = relative(BIBLE_ROOT, full);
  if (r.startsWith("..") || r.includes("\0")) return null;
  return full;
}

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("path");
  if (!path) return NextResponse.json({ error: "Missing path" }, { status: 400 });
  const versions = await listBibleVersions(path);
  return NextResponse.json({ path, versions });
}

const RestoreSchema = z.object({
  path: z.string().endsWith(".md"),
  versionId: z.string().uuid(),
  content: z.string(),
});

/**
 * Restore: replaces the current bible file with a prior version's content.
 * Also records the restore as a new bible_history row so the restore is itself versioned.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = RestoreSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const full = resolveBiblePath(parsed.data.path);
  if (!full || !existsSync(full)) return NextResponse.json({ error: "Bible file not found" }, { status: 404 });

  writeFileSync(full, parsed.data.content, "utf-8");
  await recordBibleEdit({
    path: parsed.data.path,
    content: parsed.data.content,
    editedBy: "rollback",
    editReason: `Restored from version ${parsed.data.versionId}`,
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
