import { type NextRequest, NextResponse } from "next/server";

import { callText, llmProvider, models } from "@/agents/shared/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const bedrock = Boolean(
    process.env.AWS_BEARER_TOKEN_BEDROCK || process.env.BEDROCK_API_KEY,
  );

  const body: Record<string, unknown> = {
    ok: true,
    timestamp: new Date().toISOString(),
    llm: {
      provider: llmProvider,
      heavy: models.heavy,
      light: models.light,
      region:
        llmProvider === "bedrock"
          ? process.env.BEDROCK_REGION || process.env.AWS_REGION || "us-east-1"
          : null,
    },
    integrations: {
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
      bedrock,
      supabase: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      ),
      database: Boolean(process.env.DATABASE_URL),
      instagram: Boolean(
        process.env.IG_BUSINESS_ACCOUNT_ID && process.env.IG_LONG_LIVED_TOKEN,
      ),
      youtube: Boolean(process.env.YOUTUBE_API_KEY),
      reddit: Boolean(
        process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET,
      ),
    },
  };

  // Optional live LLM probe: /api/health?llm=<LLM_PROBE_TOKEN> makes ONE real,
  // tiny completion through the active provider so we can confirm prod can
  // actually reach the model (not just that the env var is set). Gated by a
  // secret token so it can't be abused to burn tokens. Off unless the token
  // env var is set AND matches.
  const probeToken = process.env.LLM_PROBE_TOKEN;
  const asked = req.nextUrl.searchParams.get("llm");
  if (probeToken && asked && asked === probeToken) {
    const started = Date.now();
    try {
      const reply = await callText({
        model: models.heavy,
        system: "Reply with exactly the two letters: ok",
        userMessage: "ok",
        maxTokens: 5,
      });
      body.llmLive = {
        ok: true,
        model: models.heavy,
        reply: reply.trim().slice(0, 24),
        ms: Date.now() - started,
      };
    } catch (e) {
      body.llmLive = {
        ok: false,
        model: models.heavy,
        error: e instanceof Error ? e.message : String(e),
        ms: Date.now() - started,
      };
    }
  }

  return NextResponse.json(body);
}
