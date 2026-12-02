import { channelIdentity, loadChannel } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";

export interface PerformanceRecord {
  id: string;
  topic: string;
  host: string;
  ipSlug: string;
  formatSlug: string;
  mode: string;
  publishedAt: string;
  views?: number;
  saves?: number;
  shares?: number;
  comments?: number;
  likes?: number;
  followsFromPost?: number;
  avgWatchSeconds?: number;
}

export interface AnalystSuggestion {
  category: "voice" | "host" | "ip" | "format" | "platform-notes" | "anti-patterns";
  observation: string; // what the data shows
  proposed_edit: string; // suggested bible change (NOT the patch — a description)
  confidence: "low" | "medium" | "high";
  evidence: string[]; // specific post IDs that support this
}

export interface AnalystReport {
  window: string;
  summary: string;
  topPosts: Array<{ id: string; topic: string; reason: string }>;
  underperformers: Array<{ id: string; topic: string; reason: string }>;
  suggestions: AnalystSuggestion[];
}

const SCHEMA = {
  type: "object",
  properties: {
    window: { type: "string", description: "Time window this report covers (e.g., 'last 28 days')." },
    summary: { type: "string", description: "Two to four sentences. Calm. Specific." },
    topPosts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          topic: { type: "string" },
          reason: { type: "string", description: "Why this post outperformed — specific to the data." },
        },
        required: ["id", "topic", "reason"],
      },
    },
    underperformers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          topic: { type: "string" },
          reason: { type: "string" },
        },
        required: ["id", "topic", "reason"],
      },
    },
    suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["voice", "host", "ip", "format", "platform-notes", "anti-patterns"],
          },
          observation: { type: "string" },
          proposed_edit: { type: "string" },
          confidence: { type: "string", enum: ["low", "medium", "high"] },
          evidence: { type: "array", items: { type: "string" } },
        },
        required: ["category", "observation", "proposed_edit", "confidence", "evidence"],
      },
    },
  },
  required: ["window", "summary", "topPosts", "underperformers", "suggestions"],
};

/**
 * Generate an Analyst report from a window of post performance data.
 * In Phase 3, this gets wired to scheduled IG insights ingestion.
 */
export async function generateAnalystReport(opts: {
  window: string;
  posts: PerformanceRecord[];
}): Promise<AnalystReport> {
  const system = [
    `You are the Analyst agent for the ${loadChannel().name} content system. ${channelIdentity()}`,
    "",
    "Your job: review actual Instagram performance data from our own posts, find patterns, and propose specific bible edits.",
    "",
    "Rules:",
    "- Be specific. 'Host X's posts saved more this week' is useless. 'Host X's handwritten posts averaged 2.4x saves vs their talking-head posts, so propose making handwritten their default format in their host bible' is useful.",
    "- Saves are usually the #1 signal for explainer content. Watch time second. Likes least.",
    "- Don't suggest voice or anti-pattern changes from one or two data points — require multiple posts.",
    "- Confidence: 'high' = 5+ matching posts, 'medium' = 3-4, 'low' = 1-2.",
    "- Never suggest changes that contradict the voice bible or anti-patterns (for example making content more urgent when the voice bans urgency). Recommend within the channel's lane.",
    "",
    "## Current bibles (for context)",
    "",
    bible.platformNotes(),
    "",
    bible.voice(),
  ].join("\n");

  const userMessage = [
    `Window: ${opts.window}`,
    "",
    "Performance data (JSON):",
    JSON.stringify(opts.posts, null, 2),
    "",
    "Produce the Analyst report.",
  ].join("\n");

  return callStructured<AnalystReport>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_analyst_report",
    toolDescription: "Submit the periodic Analyst report.",
    schema: SCHEMA,
    maxTokens: 3072,
    temperature: 0.4,
  });
}
