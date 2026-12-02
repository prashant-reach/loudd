import { channelIdentity, hostSlugs, loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { CaptionOutput, ScriptInput, ScriptOutput } from "./shared/types";

const SCHEMA = {
  type: "object",
  properties: {
    variants: {
      type: "array",
      description: "3 caption variants, each with a different angle.",
      items: {
        type: "object",
        properties: {
          angle: { type: "string", description: "Brief label of the angle — e.g. 'extends with a number', 'asks a real question', 'normalizes the worry'" },
          text: { type: "string", description: "The full caption. First line truncated at ~125 chars must work standalone." },
        },
        required: ["angle", "text"],
      },
    },
    hashtags: {
      type: "array",
      items: { type: "string" },
      description: "4-8 hashtags. Mix: 1 broad + 2-3 mid-niche + 2-3 micro/branded.",
    },
    disclaimer: {
      type: ["string", "null"],
      description: "Mandatory disclaimer line if IP requires it (e.g. Open Books, Should I Worry About This). Null otherwise.",
    },
  },
  required: ["variants", "hashtags", "disclaimer"],
};

export async function generateCaption(opts: {
  input: ScriptInput;
  script: ScriptOutput;
}): Promise<CaptionOutput> {
  const { input, script } = opts;

  const system = [
    `You are the CaptionWriter agent for ${loadChannel().name}. ${channelIdentity()}`,
    "",
    "Rules:",
    "- Captions extend the script, never repeat it. Add a number not said in the Reel. Ask a real question. Drop an insight that didn't fit in 30s.",
    "- First line is everything — feed truncates at ~125 chars.",
    "- NO 'read till the end', NO 'save this for later', NO 'follow for more', NO 'DM me', NO 'link in bio'.",
    `- Hashtag count: 4-8. Mix: 1 broad (${fmtTags(loadChannel().hashtags.broad)}), 2-3 mid-niche (${fmtTags(loadChannel().hashtags.niche)}), 2-3 micro/branded (${fmtTags(loadChannel().hashtags.branded)}, IP-specific).`,
    loadChannel().disclaimer
      ? `- If the IP requires a disclaimer (anything naming specific products, portfolios or decisions), include this one: "${loadChannel().disclaimer}"`
      : "- Only include a disclaimer if the content genuinely needs one.",
    "",
    "## Voice bible (carefully)",
    "",
    bible.voice(),
    "",
    "## Platform notes — hashtag + caption strategy section",
    "",
    bible.platformNotes(),
  ].join("\n");

  const userMessage = [
    `IP: ${input.ipSlug}`,
    `Host: ${input.host}`,
    "",
    "Script:",
    JSON.stringify(script, null, 2),
    "",
    "Generate 3 caption variants + hashtags + disclaimer (if needed).",
  ].join("\n");

  const result = await callStructured<CaptionOutput>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_caption",
    toolDescription: "Submit caption variants, hashtags, and disclaimer.",
    schema: SCHEMA,
    maxTokens: 1536,
    temperature: 0.7,
  });

  // The model occasionally returns variants/hashtags as a STRINGIFIED JSON array, which would
  // then be stored as a JSON string in jsonb and crash the brief page. Normalize to arrays.
  return {
    variants: asArray<CaptionOutput["variants"][number]>(result.variants),
    hashtags: asArray<string>(result.hashtags),
    disclaimer: result.disclaimer ?? null,
  };
}

function fmtTags(tags: string[]): string {
  return tags.length ? `e.g. ${tags.join(", ")}` : "pick fitting ones";
}

function asArray<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed as T[];
    } catch {
      /* not JSON — fall through */
    }
  }
  return [];
}
