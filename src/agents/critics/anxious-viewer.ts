import { bible } from "../shared/bible-loader";
import { callStructured, models } from "../shared/client";
import type { CriticReport, HostSlug, ScriptOutput } from "../shared/types";

const SCHEMA = {
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["ship", "revise", "kill"] },
    body: {
      type: "string",
      description:
        "Structured critique using the AnxiousViewer framework — Gut verdict / Did I feel seen / Host's assumption about me / Line that felt off / Line that landed / Closing check / Out-of-lane risk / What's missing / Verdict",
    },
  },
  required: ["verdict", "body"],
};

export async function critiqueAnxiousViewer(script: ScriptOutput, host: HostSlug): Promise<CriticReport> {
  const system = [
    bible.critic("anxious-viewer"),
    "",
    "## WHO'S TALKING TO YOU (the assigned host)",
    "",
    "The person speaking in this script is the host below. As the anxious viewer, use this to judge whether they felt authentic and trustworthy: did it actually sound like this person, or like a generic finance creator? Did anything feel off for who they're supposed to be? Note it in your honest reaction.",
    "",
    bible.host(host),
  ].join("\n");
  const userMessage = [
    "Critique the following script in the format defined in your system prompt. You are the anxious viewer — report your honest experience of this script, not a script-doctor's edits. Include whether the host felt like themselves or like a generic creator.",
    "",
    "## Script",
    "",
    `Cover text: "${script.cover_text}"`,
    `Hook: "${script.hook}"`,
    "",
    "Beats:",
    ...script.beats.map((b) => `  [${b.time}] ${b.speaker}: ${b.line}`),
    "",
    "On-screen text:",
    ...script.on_screen_text_beats.map((b) => `  [${b.time}] "${b.text}"`),
    "",
    `Save beat: ${script.save_beat.what}`,
    `Settle line: "${script.settle_line}"`,
  ].join("\n");

  const result = await callStructured<{ verdict: "ship" | "revise" | "kill"; body: string }>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_critique",
    toolDescription: "Submit the AnxiousViewer critique with a verdict and structured body.",
    schema: SCHEMA,
    maxTokens: 4096,
    temperature: 0.6,
  });

  return {
    critic: "anxious-viewer",
    verdict: result.verdict ?? "revise",
    body: (result.body && result.body.trim()) || "(AnxiousViewer returned no body — likely token cap or schema-violation retry)",
  };
}
