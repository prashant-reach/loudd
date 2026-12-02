import { NextResponse } from "next/server";
import { z } from "zod";

import { generateAnalystReport, type PerformanceRecord } from "@/agents/analyst";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

const Schema = z.object({
  window: z.string(),
  posts: z.array(
    z.object({
      id: z.string(),
      topic: z.string(),
      host: z.string(),
      ipSlug: z.string(),
      formatSlug: z.string(),
      mode: z.string(),
      publishedAt: z.string(),
      views: z.number().optional(),
      saves: z.number().optional(),
      shares: z.number().optional(),
      comments: z.number().optional(),
      likes: z.number().optional(),
      followsFromPost: z.number().optional(),
      avgWatchSeconds: z.number().optional(),
    }),
  ),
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
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const report = await generateAnalystReport({
      window: parsed.data.window,
      posts: parsed.data.posts as PerformanceRecord[],
    });
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json(
      { error: "Analyst failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
