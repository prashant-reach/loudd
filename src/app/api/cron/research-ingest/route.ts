import { NextResponse } from "next/server";

import { ingestAll } from "@/agents/research-ingester";
import { withCronRun } from "@/lib/persistence/cron-runs";
import { isVercelCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!isVercelCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return await withCronRun("research-ingest", async () => {
    const report = await ingestAll();
    return {
      result: NextResponse.json({ ok: true, report }),
      payload: report as unknown as Record<string, unknown>,
    };
  });
}

// Allow manual trigger via POST for testing
export async function POST(req: Request) {
  return GET(req);
}
