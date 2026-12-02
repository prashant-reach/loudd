import { hostSlugSchema } from "@/config/channel";
import { NextResponse } from "next/server";
import { z } from "zod";

import { generateTopicCandidates } from "@/agents/researcher";
import { apiGuard } from "@/lib/api-auth";
import { saveTopic } from "@/lib/topics";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

const Schema = z.object({
  context: z.string().optional(),
  count: z.number().int().min(1).max(20).optional(),
  hostBias: hostSlugSchema.optional(),
});

export async function POST(req: Request) {
  const guard = await apiGuard(req, {
    rateLimit: { limit: 10, windowSeconds: 3600, keyPart: "research" },
  });
  if (!guard.proceed) return guard.response!;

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
    const candidates = await generateTopicCandidates(parsed.data);
    const saved = await Promise.all(
      candidates.map((c) =>
        saveTopic({
          title: c.title,
          summary: c.summary,
          viewerWorry: c.viewerWorry,
          suggestedHost: c.suggestedHost,
          suggestedIp: c.suggestedIp,
          suggestedFormat: c.suggestedFormat,
          suggestedMode: c.suggestedMode,
          score: c.score,
          scoreReason: c.scoreReason,
          sources: c.sources ?? [],
          whatWorks: c.whatWorks ?? "",
          contentType: c.contentType ?? "evergreen",
          seriesKey: c.seriesKey,
          seriesPart: c.seriesPart,
          source: parsed.data.context ? "researcher+context" : "researcher",
        }),
      ),
    );
    return NextResponse.json({ topics: saved });
  } catch (err) {
    return NextResponse.json(
      { error: "Researcher failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
