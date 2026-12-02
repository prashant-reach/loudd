import { NextResponse } from "next/server";
import { z } from "zod";

import { deleteTopic, getTopic, updateTopicDirection, updateTopicStatus } from "@/lib/topics";

export const dynamic = "force-dynamic";

const PatchSchema = z
  .object({
    status: z.enum(["inbox", "later", "approved", "rejected", "in_progress", "completed"]).optional(),
    direction: z.string().max(1000).optional(),
  })
  .refine((d) => d.status !== undefined || d.direction !== undefined, {
    message: "Provide status and/or direction",
  });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const topic = await getTopic(id);
  if (!topic) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ topic });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  let topic = null;
  if (parsed.data.direction !== undefined) {
    topic = await updateTopicDirection(id, parsed.data.direction);
  }
  if (parsed.data.status !== undefined) {
    topic = await updateTopicStatus(id, parsed.data.status);
  }
  if (!topic) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ topic });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await deleteTopic(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
