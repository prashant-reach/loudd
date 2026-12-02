import { loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { ScriptInput, ScriptOutput } from "./shared/types";

export interface CarouselSlide {
  index: number;
  heading: string;
  body: string;
  visualNote: string; // what should be in the slide visually (numbers, framework, etc.)
}

export interface CarouselOutput {
  slides: CarouselSlide[]; // 5-7 slides
  caption_first_line: string;
}

const SCHEMA = {
  type: "object",
  properties: {
    slides: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "number" },
          heading: { type: "string", description: "Max 7 words. Bold. Large on slide." },
          body: { type: "string", description: "Max 25 words. Supporting text." },
          visualNote: { type: "string", description: "What's visually shown on this slide (numbers, framework, chart, comparison, screen capture)" },
        },
        required: ["index", "heading", "body", "visualNote"],
      },
    },
    caption_first_line: {
      type: "string",
      description: "First line of the caption for this carousel — must work standalone if truncated at 125 chars.",
    },
  },
  required: ["slides", "caption_first_line"],
};

/**
 * Generate a 5-7 slide carousel companion for a Reel script.
 * Per bible/formats/carousel.md, every Reel auto-spawns a paired carousel.
 */
export async function generateCarousel(opts: {
  input: ScriptInput;
  script: ScriptOutput;
}): Promise<CarouselOutput> {
  const { input, script } = opts;

  const system = [
    `You are the Carousel generator for ${loadChannel().name}. Convert a Reel script into a 5-7 slide carousel companion.`,
    "",
    "Rules:",
    "- The carousel is what viewers SAVE. Make every slide screenshot-worthy.",
    "- Slide 1 (cover): same cover text as Reel + visual hook.",
    "- Slide 2: frame the worry (what is this about?)",
    "- Slide 3: the numbers / framework / comparison (THE save trigger)",
    "- Slide 4: the lived anchor or story moment",
    "- Slide 5: the non-obvious takeaway",
    "- Slides 6-7 (optional): counter-take or 'what about X', and a closing question",
    "- Final slide: looped question, NO CTA, NO 'follow for more'",
    "",
    "- Heading max 7 words. Body max 25 words. Visual note describes what's on screen.",
    "- Stay in the channel's voice — calm, comfort, no urgency, no preachy wrap-ups.",
    "",
    "## Format spec",
    "",
    bible.format("carousel"),
    "",
    "## Voice (calm, friend-tone, never preachy)",
    "",
    bible.voice(),
  ].join("\n");

  const userMessage = [
    `Topic: ${input.topic}`,
    `Host: ${input.host}`,
    `IP: ${input.ipSlug}`,
    "",
    "Script being converted:",
    JSON.stringify(script, null, 2),
    "",
    "Generate the carousel companion (5-7 slides + first line of caption).",
  ].join("\n");

  return callStructured<CarouselOutput>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_carousel",
    toolDescription: "Submit the carousel companion for this Reel script.",
    schema: SCHEMA,
    maxTokens: 2048,
    temperature: 0.5,
  });
}
