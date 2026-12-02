import { NextResponse } from "next/server";
import { z } from "zod";

import { generateVariant } from "@/agents/ab-variant";
import { apiGuard } from "@/lib/api-auth";
import { loadBundle } from "@/lib/bundles";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

const Schema = z.object({
  bundleId: z.string(),
  hypothesis: z.string().min(8),
});

export async function POST(req: Request) {
  const guard = await apiGuard(req, {
    rateLimit: { limit: 10, windowSeconds: 3600, keyPart: "variant" },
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
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const bundle = await loadBundle(parsed.data.bundleId);
  if (!bundle) return NextResponse.json({ error: "Bundle not found" }, { status: 404 });

  try {
    const variant = await generateVariant({
      base: bundle.script,
      baseContext: {
        host: bundle.input.host,
        ipSlug: bundle.input.ipSlug,
        formatSlug: bundle.input.formatSlug,
        mode: bundle.input.mode,
        topic: bundle.input.topic,
      },
      hypothesis: parsed.data.hypothesis,
    });
    return NextResponse.json({ variant });
  } catch (err) {
    return NextResponse.json(
      { error: "Variant generation failed", message: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
