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
        "Structured critique using the framework in your system prompt — Verdict / What's working / Hook physics / Retention check / Algorithmic risk / Niche differentiation / Specific rewrites / What's missing",
    },
  },
  required: ["verdict", "body"],
};

export async function critiqueInstaExpert(script: ScriptOutput, host: HostSlug): Promise<CriticReport> {
  const system = [
    bible.critic("insta-expert"),
    "",
    "## THE ASSIGNED HOST (judge the script against this persona)",
    "",
    "The script below is supposed to be in this host's voice. Use this bible to check host fidelity: does it sound like THIS host (their energy, tics, anchors), does it use only anchors/claims consistent with their real life, and does it violate any of their hard no-go rules? Call out any drift or violation explicitly in your critique, and let it weigh on your verdict.",
    "",
    bible.host(host),
  ].join("\n");
  const userMessage = [
    "Critique the following script in the format defined in your system prompt. Include an explicit host-fidelity check: does it sound like the assigned host and respect their no-go rules?",
    "",
    "## Script",
    "",
    `Cover text: "${script.cover_text}"`,
    `Cover face position: ${script.cover_face_position}`,
    `Audio strategy: ${script.audio_strategy}`,
    "",
    `Hook (0-1.7s): "${script.hook}"`,
    "",
    "Beats:",
    ...script.beats.map((b) => `  [${b.time}] ${b.speaker}: ${b.line}`),
    "",
    "On-screen text:",
    ...script.on_screen_text_beats.map((b) => `  [${b.time}] ${b.style}: "${b.text}"`),
    "",
    `Save beat: [${script.save_beat.time}] ${script.save_beat.what}`,
    `Settle line: "${script.settle_line}"`,
    `Word count: ${script.word_count_estimate}`,
    `Carousel companion: ${script.carousel_companion}`,
  ].join("\n");

  const result = await callStructured<{ verdict: "ship" | "revise" | "kill"; body: string }>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_critique",
    toolDescription: "Submit the InstaExpert critique with a verdict and structured body.",
    schema: SCHEMA,
    maxTokens: 4096,
    temperature: 0.4,
  });

  return {
    critic: "insta-expert",
    verdict: result.verdict ?? "revise",
    body: (result.body && result.body.trim()) || "(InstaExpert returned no body — likely token cap or schema-violation retry)",
  };
}
