import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { chatTurn, type ChatMessage } from "@/agents/manager-chat";
import { apiGuard } from "@/lib/api-auth";
import { loadThread, saveMessage } from "@/lib/persistence/manager-chat";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const Schema = z.object({
  threadId: z.string().uuid().optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).optional(),
  userMessage: z.string().min(1),
});

export async function POST(req: Request) {
  const guard = await apiGuard(req, {
    rateLimit: { limit: 60, windowSeconds: 3600, keyPart: "manager-chat" },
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

  const threadId = parsed.data.threadId ?? randomUUID();
  // Prefer DB history if a thread exists; else use whatever the client sent
  const dbHistory = await loadThread(threadId);
  const history: ChatMessage[] =
    dbHistory.length > 0
      ? dbHistory.map((m) => ({ role: m.role, content: m.content }))
      : (parsed.data.history as ChatMessage[]) ?? [];

  try {
    const result = await chatTurn({
      history,
      userMessage: parsed.data.userMessage,
    });
    await saveMessage({ threadId, role: "user", content: parsed.data.userMessage }).catch(() => {});
    await saveMessage({ threadId, role: "assistant", content: result.reply }).catch(() => {});
    return NextResponse.json({ threadId, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: "Manager failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
