import { NextResponse } from "next/server";

import { listCronRuns } from "@/lib/persistence/cron-runs";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const route = url.searchParams.get("route") ?? undefined;
  const runs = await listCronRuns(route, 50);
  return NextResponse.json({ runs });
}
