import { NextResponse } from "next/server";
import { z } from "zod";

import { generateCarousel, type CarouselOutput } from "@/agents/carousel";
import { generateXThread, type XThread } from "@/agents/x-thread";
import { apiGuard } from "@/lib/api-auth";
import { loadBundle } from "@/lib/persistence/bundles";

export const dynamic = "force-dynamic";
export const maxDuration = 240;

const Schema = z.object({
  bundleId: z.string(),
  types: z.array(z.enum(["carousel", "x-thread"])).min(1),
});

export async function POST(req: Request) {
  const guard = await apiGuard(req, {
    rateLimit: { limit: 20, windowSeconds: 3600, keyPart: "companions" },
  });
  if (!guard.proceed) return guard.response!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const bundle = await loadBundle(parsed.data.bundleId);
  if (!bundle) return NextResponse.json({ error: "Bundle not found" }, { status: 404 });

  const result: { carousel?: CarouselOutput; xThread?: XThread } = {};
  try {
    const tasks: Promise<void>[] = [];
    if (parsed.data.types.includes("carousel")) {
      tasks.push(
        generateCarousel({ input: bundle.input, script: bundle.script }).then((c) => {
          result.carousel = c;
        }),
      );
    }
    if (parsed.data.types.includes("x-thread")) {
      tasks.push(
        generateXThread({ input: bundle.input, script: bundle.script }).then((x) => {
          result.xThread = x;
        }),
      );
    }
    await Promise.all(tasks);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: "Companion generation failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
