import { NextResponse } from "next/server";

import { listThreads, loadThread } from "@/lib/persistence/manager-chat";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const threadId = url.searchParams.get("threadId");
  if (threadId) {
    const messages = await loadThread(threadId);
    return NextResponse.json({ threadId, messages });
  }
  const threads = await listThreads();
  return NextResponse.json({ threads });
}
