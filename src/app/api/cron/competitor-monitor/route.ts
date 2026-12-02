import { NextResponse } from "next/server";

import { runCompetitorMonitor } from "@/agents/competitor-monitor";
import { isVercelCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!isVercelCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const report = await runCompetitorMonitor();
    return NextResponse.json({
      ok: true,
      runAt: report.runAt,
      totalScanned: report.totalPostsScanned,
      breakouts: report.breakouts.length,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
