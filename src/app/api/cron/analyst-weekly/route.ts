import { NextResponse } from "next/server";

import { generateAnalystReport, type PerformanceRecord } from "@/agents/analyst";
import { fetchReelInsights } from "@/integrations/instagram";
import { isVercelCron } from "@/lib/cron-auth";
import { withCronRun } from "@/lib/persistence/cron-runs";
import { listRecentPublished, savePerformanceSnapshot } from "@/lib/persistence/performance";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Weekly Analyst run:
 *   1. List posts published in last 7 days from DB
 *   2. For each: fetch IG insights (mocks without env vars), save snapshot
 *   3. Generate Analyst report from the data
 *   4. Save report (latest = generated/analyst/latest.json) for the dashboard
 */
export async function GET(req: Request) {
  if (!isVercelCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return await withCronRun<NextResponse>("analyst-weekly", async () => {
    const recent = await listRecentPublished(7);

    if (recent.length === 0) {
      return {
        result: NextResponse.json({
          ok: true,
          message: "No posts published in the last 7 days.",
          recent: 0,
        }) as NextResponse,
        payload: { recent: 0, snapshotsTaken: 0 },
      };
    }

    // Fetch IG insights for each + persist snapshot
    const performanceRecords: PerformanceRecord[] = [];
    let snapshotsTaken = 0;

    for (const r of recent) {
      let insights: Awaited<ReturnType<typeof fetchReelInsights>> | null = null;
      try {
        insights = await fetchReelInsights(r.igPostId ?? "mock");
      } catch (err) {
        console.warn(`[analyst-weekly] insights fetch failed for ${r.igPostId}:`, err);
      }

      if (insights) {
        await savePerformanceSnapshot({
          postId: r.postId,
          views: insights.views,
          reach: insights.reach,
          impressions: insights.impressions,
          saves: insights.saves,
          shares: insights.shares,
          comments: insights.comments,
          likes: insights.likes,
          followsFromPost: insights.followsFromPost,
          avgWatchSeconds: insights.avgWatchSeconds,
        });
        snapshotsTaken++;

        performanceRecords.push({
          id: r.scriptId,
          topic: r.topicTitle,
          host: r.host,
          ipSlug: r.ipSlug,
          formatSlug: r.formatSlug,
          mode: r.mode,
          publishedAt: r.publishedAt.toISOString(),
          views: insights.views,
          saves: insights.saves,
          shares: insights.shares,
          comments: insights.comments,
          likes: insights.likes,
          followsFromPost: insights.followsFromPost,
          avgWatchSeconds: insights.avgWatchSeconds,
        });
      }
    }

    // Generate Analyst report
    const report = await generateAnalystReport({ window: "last 7 days", posts: performanceRecords });

    // Persist the report to disk for the dashboard to read
    const { mkdirSync, writeFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const dir = join(process.cwd(), "generated", "analyst");
    mkdirSync(dir, { recursive: true });
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const stored = { ...report, generatedAt: new Date().toISOString() };
    writeFileSync(join(dir, `${ts}.json`), JSON.stringify(stored, null, 2));
    writeFileSync(join(dir, "latest.json"), JSON.stringify(stored, null, 2));

    return {
      result: NextResponse.json({
        ok: true,
        window: report.window,
        recent: recent.length,
        snapshotsTaken,
        suggestions: report.suggestions.length,
      }) as NextResponse,
      payload: {
        recent: recent.length,
        snapshotsTaken,
        suggestions: report.suggestions.length,
      },
    };
  });
}
