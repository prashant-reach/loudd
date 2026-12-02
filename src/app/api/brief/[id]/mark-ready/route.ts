import { NextResponse } from "next/server";
import { z } from "zod";

import { apiGuard } from "@/lib/api-auth";
import { markEditorReady } from "@/lib/persistence/bundles";

export const dynamic = "force-dynamic";

const Schema = z.object({
  editorNotes: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Brief mutation routes are intentionally public (editor doesn't have an account).
  // Rate-limit by IP to prevent abuse if a brief URL leaks.
  const guard = await apiGuard(req, {
    allowAnonymous: true,
    rateLimit: { limit: 20, windowSeconds: 600, keyPart: "brief-mark-ready" },
  });
  if (!guard.proceed) return guard.response!;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const ok = await markEditorReady(id, parsed.data.editorNotes);
  if (!ok) {
    return NextResponse.json(
      {
        error: "Couldn't mark ready",
        message:
          "Either the bundle wasn't found OR persistence is disk-only (DATABASE_URL not set). Editor mark-ready is DB-backed.",
      },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
