import { NextResponse } from "next/server";
import { z } from "zod";

import { apiGuard } from "@/lib/api-auth";
import { schedulePost } from "@/lib/persistence/posts";

export const dynamic = "force-dynamic";

const Schema = z.object({
  scheduledFor: z.string().datetime(),
  scheduledBy: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Scheduling is a team action — require auth.
  const guard = await apiGuard(req, {
    rateLimit: { limit: 30, windowSeconds: 600, keyPart: "brief-schedule" },
  });
  if (!guard.proceed) return guard.response!;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updated = await schedulePost({
    scriptId: id,
    scheduledFor: new Date(parsed.data.scheduledFor),
    scheduledBy: parsed.data.scheduledBy,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "Not updated", message: "Post not found or DATABASE_URL not set" },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, post: updated });
}
