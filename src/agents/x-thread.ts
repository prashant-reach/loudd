import { loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { ScriptInput, ScriptOutput } from "./shared/types";

export interface XThread {
  tweets: string[]; // each tweet ≤ 280 chars
  topic_tags: string[];
}

const SCHEMA = {
  type: "object",
  properties: {
    tweets: {
      type: "array",
      items: { type: "string", description: "Single tweet, max 280 chars" },
      description: "5-8 tweets. First tweet must work standalone — that's the hook.",
    },
    topic_tags: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["tweets", "topic_tags"],
};

/**
 * Generate a Twitter/X thread companion for a Reel script.
 * Pairs a Reel with a thread that runs the same anchor in long form.
 */
export async function generateXThread(opts: {
  input: ScriptInput;
  script: ScriptOutput;
}): Promise<XThread> {
  const { input, script } = opts;

  const system = [
    `You are the Twitter/X thread drafter for ${loadChannel().name}. Convert a Reel script into a 5-8 tweet thread.`,
    "",
    "Rules:",
    "- First tweet must stand alone. It's the hook on the timeline.",
    "- Each tweet ≤ 280 chars. Most should be shorter (150-220) for readability.",
    "- Stay in the channel's voice as defined in the voice bible below. Never preachy.",
    "- Thread structure: hook → context → the math/anchor → the walk-through → the close.",
    "- Last tweet: a question the reader can sit with. NOT 'RT if you agree' or 'follow for more'.",
    "- Use the SAME anchors as the Reel (named people, real numbers, specific moments). Don't generalize.",
    "- No emoji clutter. Max 1-2 emojis across the whole thread, if any.",
    "- No '🧵' (thread emoji) — outdated and corny.",
    "",
    "## Voice",
    "",
    bible.voice(),
  ].join("\n");

  const userMessage = [
    `Topic: ${input.topic}`,
    `Host: ${input.host}`,
    "",
    "Reel script:",
    JSON.stringify(script, null, 2),
    "",
    "Generate the X thread.",
  ].join("\n");

  return callStructured<XThread>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_x_thread",
    toolDescription: "Submit the Twitter/X thread companion.",
    schema: SCHEMA,
    maxTokens: 2048,
    temperature: 0.7,
  });
}
