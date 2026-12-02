import { NextResponse } from "next/server";
import { z } from "zod";

import { apiGuard } from "@/lib/api-auth";
import { attachVideoAsset } from "@/lib/persistence/posts";

export const dynamic = "force-dynamic";

const Schema = z.object({
  videoUrl: z.string().url(),
  uploadedBy: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await apiGuard(req, {
    allowAnonymous: true,
    rateLimit: { limit: 30, windowSeconds: 600, keyPart: "brief-video" },
  });
  if (!guard.proceed) return guard.response!;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const updated = await attachVideoAsset({
    scriptId: id,
    videoAssetUrl: parsed.data.videoUrl,
    uploadedBy: parsed.data.uploadedBy,
  });

  if (!updated) {
    return NextResponse.json(
      {
        error: "Not updated",
        message: "Script not found, OR DATABASE_URL not set (this flow requires DB)",
      },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, post: updated });
}
