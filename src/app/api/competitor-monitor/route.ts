import { NextResponse } from "next/server";

import { loadLatestReport, runCompetitorMonitor } from "@/agents/competitor-monitor";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET() {
  const report = loadLatestReport();
  return NextResponse.json({ report });
}

export async function POST() {
  try {
    const report = await runCompetitorMonitor();
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json(
      { error: "Monitor run failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
