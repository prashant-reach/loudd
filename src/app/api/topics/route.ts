import { hostSlugSchema } from "@/config/channel";
import { NextResponse } from "next/server";
import { z } from "zod";

import { bulkUpdateTopicStatus, listTopics, saveTopic } from "@/lib/topics";
import type { StoredTopic } from "@/lib/topics";

export const dynamic = "force-dynamic";

const STATUS_VALUES = ["inbox", "later", "approved", "rejected", "in_progress", "completed"] as const;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const status = url.searchParams.get("status") as StoredTopic["status"] | null;
  const topics = await listTopics(status ?? undefined);
  return NextResponse.json({ topics });
}

const CreateSchema = z.object({
  title: z.string().min(3),
  summary: z.string().min(3),
  viewerWorry: z.string().min(3),
  suggestedHost: hostSlugSchema,
  suggestedIp: z.string(),
  suggestedFormat: z.string(),
  suggestedMode: z.enum(["punch", "narrative"]),
  score: z.number().min(0).max(1).optional(),
  scoreReason: z.string().optional(),
  source: z.string().optional(),
  contentType: z.enum(["news", "evergreen", "series", "seasonal", "cultural"]).optional(),
  seriesKey: z.string().optional(),
  seriesPart: z.string().optional(),
});

/** Bulk status change (bulk dismiss / approve from the inbox). */
const BulkPatchSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
  status: z.enum(STATUS_VALUES),
});

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = BulkPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const updated = await bulkUpdateTopicStatus(parsed.data.ids, parsed.data.status);
  return NextResponse.json({ updated });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const saved = await saveTopic({
    title: parsed.data.title,
    summary: parsed.data.summary,
    viewerWorry: parsed.data.viewerWorry,
    suggestedHost: parsed.data.suggestedHost,
    suggestedIp: parsed.data.suggestedIp,
    suggestedFormat: parsed.data.suggestedFormat,
    suggestedMode: parsed.data.suggestedMode,
    score: parsed.data.score ?? 0.7,
    scoreReason: parsed.data.scoreReason ?? "manual",
    source: parsed.data.source ?? "manual",
    sources: [],
    whatWorks: "Manually added by team.",
    contentType: parsed.data.contentType ?? "evergreen",
    seriesKey: parsed.data.seriesKey,
    seriesPart: parsed.data.seriesPart,
  });
  return NextResponse.json({ topic: saved });
}
