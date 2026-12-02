import { loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { EditorBriefOutput, ScriptInput, ScriptOutput } from "./shared/types";

const SCHEMA = {
  type: "object",
  properties: {
    format: { type: "string" },
    shot_list: {
      type: "array",
      items: {
        type: "object",
        properties: {
          time: { type: "string" },
          shot: { type: "string", description: "What's in frame at this moment" },
          notes: { type: "string", description: "Editing notes for this shot — cuts, zooms, text overlays, etc." },
        },
        required: ["time", "shot", "notes"],
      },
    },
    b_roll: {
      type: "array",
      items: { type: "string" },
      description:
        "B-roll suggestions with specific search terms. Empty array if format prohibits B-roll (e.g. screen-share, handwritten).",
    },
    on_screen_text: {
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
    subtitle_style: {
      type: "string",
      description: "Subtitle style, color, position, size — burned-in, max 5 words per beat.",
    },
    music_vibe: {
      type: "string",
      description: "Music brief — instrumental/none/light pad. Never beats for finance content.",
    },
    cuts: {
      type: "string",
      description: "Pacing notes — jump cuts, hard cuts, zoom-in/out, when to cut.",
    },
    references: {
      type: "array",
      items: { type: "string" },
      description: "Reference posts or visual references the editor should look at",
    },
    redactions: {
      type: "array",
      items: { type: "string" },
      description: "PII or sensitive content to blur/redact in any screen-share footage",
    },
  },
  required: ["format", "shot_list", "b_roll", "on_screen_text", "subtitle_style", "music_vibe", "cuts", "references", "redactions"],
};

export async function generateEditorBrief(opts: {
  input: ScriptInput;
  script: ScriptOutput;
}): Promise<EditorBriefOutput> {
  const { input, script } = opts;

  const system = [
    `You are the EditorBrief agent for ${loadChannel().name}. You convert an approved script into a structured editing brief — every cut, every B-roll suggestion, every on-screen text beat, every reference.`,
    "",
    "The brief must be specific enough that an editor can cut the video without asking questions. Time marks must align with the script's beats.",
    "",
    "## Format spec (read carefully)",
    "",
    bible.format(input.formatSlug),
    "",
    "## Platform mechanics",
    "",
    bible.platformNotes(),
  ].join("\n");

  const userMessage = [
    `Format: ${input.formatSlug}`,
    `Host: ${input.host}`,
    `Mode: ${input.mode}`,
    "",
    "Script:",
    JSON.stringify(script, null, 2),
    "",
    "Generate the editor brief now.",
  ].join("\n");

  return callStructured<EditorBriefOutput>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_editor_brief",
    toolDescription: "Submit the structured editor brief.",
    schema: SCHEMA,
    maxTokens: 3072,
    temperature: 0.4,
  });
}
