import { NextResponse } from "next/server";
import { z } from "zod";

import { publishReel } from "@/integrations/instagram";

export const dynamic = "force-dynamic";
export const maxDuration = 240;

const Schema = z.object({
  videoUrl: z.string().url(),
  coverUrl: z.string().url().optional(),
  caption: z.string().min(1),
  shareToFeed: z.boolean().optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await publishReel(parsed.data);
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      { error: "Publish failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
