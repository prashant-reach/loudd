import { NextResponse } from "next/server";
import { z } from "zod";

import { apiGuard } from "@/lib/api-auth";
import { approveCut } from "@/lib/persistence/posts";

export const dynamic = "force-dynamic";

const Schema = z.object({
  approvedBy: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Cut approval is a team action — require auth.
  const guard = await apiGuard(req, {
    rateLimit: { limit: 30, windowSeconds: 600, keyPart: "brief-approve-cut" },
  });
  if (!guard.proceed) return guard.response!;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const updated = await approveCut({
    scriptId: id,
    approvedBy: parsed.data.approvedBy,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "Not updated", message: "Post not found or DATABASE_URL not set" },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, post: updated });
}
