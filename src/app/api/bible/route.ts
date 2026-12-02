import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";

import { NextResponse } from "next/server";

import { recordBibleEdit } from "@/lib/persistence/bible-history";

const BIBLE_ROOT = join(process.cwd(), "bible");

function resolveBiblePath(rel: string): string | null {
  // Block path traversal — only allow paths inside the bible/ directory
  const full = normalize(join(BIBLE_ROOT, rel));
  if (!full.startsWith(BIBLE_ROOT + "/") && full !== BIBLE_ROOT) return null;
  const r = relative(BIBLE_ROOT, full);
  if (r.startsWith("..") || r.includes("\0")) return null;
  return full;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("path");
  if (!path) return NextResponse.json({ error: "Missing path" }, { status: 400 });
  if (!path.endsWith(".md")) return NextResponse.json({ error: "Only .md files" }, { status: 400 });

  const full = resolveBiblePath(path);
  if (!full || !existsSync(full)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const content = readFileSync(full, "utf-8");
  return NextResponse.json({ path, content });
}

export async function PUT(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("path");
  if (!path) return NextResponse.json({ error: "Missing path" }, { status: 400 });
  if (!path.endsWith(".md")) return NextResponse.json({ error: "Only .md files" }, { status: 400 });

  const full = resolveBiblePath(path);
  if (!full) return NextResponse.json({ error: "Invalid path" }, { status: 400 });

  const body = await req.json().catch(() => null) as { content?: string } | null;
  if (!body || typeof body.content !== "string") {
    return NextResponse.json({ error: "Missing content" }, { status: 400 });
  }

  // Ensure parent dir exists; we only allow editing existing files for safety
  if (!existsSync(dirname(full))) {
    return NextResponse.json({ error: "Parent directory missing" }, { status: 400 });
  }
  if (!existsSync(full)) {
    return NextResponse.json({ error: "File does not exist (cannot create new bibles via API)" }, { status: 400 });
  }

  writeFileSync(full, body.content, "utf-8");
  // Snapshot to bible_history (no-op if DB not connected)
  await recordBibleEdit({
    path,
    content: body.content,
    editedBy: "ui",
  }).catch(() => {});
  return NextResponse.json({ path, saved: true, bytes: body.content.length });
}
