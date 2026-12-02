import { hostSlugSchema } from "@/config/channel";
import { NextResponse } from "next/server";
import { z } from "zod";

import { runPipeline } from "@/agents/manager";
import { bible } from "@/agents/shared/bible-loader";
import type { ScriptInput } from "@/agents/shared/types";
import { apiGuard } from "@/lib/api-auth";
import { saveBundle } from "@/lib/persistence/bundles";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const InputSchema = z.object({
  topic: z.string().min(8),
  host: hostSlugSchema,
  ipSlug: z.string(),
  formatSlug: z.string(),
  mode: z.enum(["punch", "narrative"]),
  notes: z.string().optional(),
  seriesPart: z.string().optional(),
});

export async function POST(req: Request) {
  const guard = await apiGuard(req, {
    rateLimit: { limit: 20, windowSeconds: 3600, keyPart: "generate" },
  });
  if (!guard.proceed) return guard.response!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = InputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const input: ScriptInput = parsed.data;

  if (!bible.listIps().includes(input.ipSlug)) {
    return NextResponse.json({ error: `Unknown IP: ${input.ipSlug}` }, { status: 400 });
  }
  if (!bible.listFormats().includes(input.formatSlug)) {
    return NextResponse.json({ error: `Unknown format: ${input.formatSlug}` }, { status: 400 });
  }

  try {
    const bundle = await runPipeline(input);
    const id = await saveBundle(input, bundle);
    return NextResponse.json({ id, bundle });
  } catch (err) {
    let message: string;
    if (err instanceof Error) message = err.message;
    else if (typeof err === "string") message = err;
    else {
      try {
        message = JSON.stringify(err);
      } catch {
        message = "Unknown error";
      }
    }
    return NextResponse.json({ error: "Pipeline failed", message }, { status: 500 });
  }
}
