import { hostSlugs, loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { HostSlug, Mode, ScriptOutput } from "./shared/types";

/**
 * Phase 4: A/B variant generator.
 *
 * Takes an approved script and a hypothesis, produces an alternate version that tests the hypothesis.
 * The two variants run as separate posts in close proximity; the Analyst attributes performance.
 */

export interface VariantInput {
  base: ScriptOutput;
  baseContext: { host: HostSlug; ipSlug: string; formatSlug: string; mode: Mode; topic: string };
  hypothesis: string; // e.g., "a shorter hook performs better on talking-head posts"
}

function buildSchema() {
  return {
  type: "object",
  properties: {
    variantHypothesisTest: {
      type: "string",
      description: "Exactly what changes in this variant to test the hypothesis. One sentence.",
    },
    script: {
      type: "object",
      properties: {
        cover_text: { type: "string" },
        cover_face_position: { type: "string", enum: ["left", "right", "center"] },
        audio_strategy: { type: "string", enum: ["original", "trending"] },
        hook: { type: "string" },
        beats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              time: { type: "string" },
              speaker: { type: "string", enum: hostSlugs() },
              line: { type: "string" },
            },
            required: ["time", "speaker", "line"],
          },
        },
        on_screen_text_beats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              time: { type: "string" },
              text: { type: "string" },
              style: { type: "string", enum: ["large-bold", "subtitle", "highlight"] },
            },
            required: ["time", "text", "style"],
          },
        },
        save_beat: {
          type: "object",
          properties: { time: { type: "string" }, what: { type: "string" } },
          required: ["time", "what"],
        },
        settle_line: { type: "string" },
        word_count_estimate: { type: "number" },
        carousel_companion: { type: "boolean" },
      },
      required: [
        "cover_text",
        "cover_face_position",
        "audio_strategy",
        "hook",
        "beats",
        "on_screen_text_beats",
        "save_beat",
        "settle_line",
        "word_count_estimate",
        "carousel_companion",
      ],
    },
  },
  required: ["variantHypothesisTest", "script"],
  };
}

export async function generateVariant(input: VariantInput): Promise<{
  variantHypothesisTest: string;
  script: ScriptOutput;
}> {
  const system = [
    `You are the A/B Variant agent for ${loadChannel().name}.`,
    "",
    "Given a base script + a hypothesis, produce a variant that tests the hypothesis while keeping everything else equal. The variant must:",
    "- Stay in our voice (calm, friend-tone, never preachy)",
    "- Use the same topic and viewer worry",
    "- Differ ONLY in the dimension(s) the hypothesis names",
    "- Pass all the same anti-patterns and anti-AI-tells rules",
    "",
    "Examples of valid hypotheses:",
    "- 'shorter hook'  → keep everything else; rewrite only the hook to be shorter and test",
    "- 'no on-screen text overlay on save beat'  → keep all spoken content; remove the overlay to test save impact",
    "- 'punch mode instead of narrative'  → compress the script to 35-65 words while preserving the anchor",
    "- 'cover frame as a number, not a question' → only change the cover, leave hook intact",
    "",
    "## Voice (carefully)",
    "",
    bible.voice(),
    "",
    "## Anti-AI tells",
    "",
    bible.antiAiTells(),
  ].join("\n");

  const userMessage = [
    `Topic: ${input.baseContext.topic}`,
    `Host: ${input.baseContext.host}`,
    `IP: ${input.baseContext.ipSlug}`,
    `Format: ${input.baseContext.formatSlug}`,
    `Mode: ${input.baseContext.mode}`,
    "",
    `Hypothesis to test: ${input.hypothesis}`,
    "",
    "Base script (JSON):",
    JSON.stringify(input.base, null, 2),
    "",
    "Generate the variant.",
  ].join("\n");

  return callStructured({
    model: models.heavy,
    system,
    userMessage,
    toolName: "submit_variant",
    toolDescription: "Submit the A/B variant.",
    schema: buildSchema(),
    maxTokens: 4096,
    temperature: 0.7,
  });
}
