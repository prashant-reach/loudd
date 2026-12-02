import { NextResponse } from "next/server";

import { generateTopicCandidates } from "@/agents/researcher";
import { isVercelCron } from "@/lib/cron-auth";
import { saveTopic } from "@/lib/topics";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!isVercelCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    // Daily run — generate 5 candidates from competitor breakout intel + evergreen IP catalogue
    const candidates = await generateTopicCandidates({ count: 5 });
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
          source: "cron-researcher",
        }),
      ),
    );
    return NextResponse.json({ ok: true, saved: saved.length });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
