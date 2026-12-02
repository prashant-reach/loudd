import { channelIdentity, hostRosterForPrompt, loadChannel } from "@/config/channel";
import Anthropic from "@anthropic-ai/sdk";

import { bible } from "./shared/bible-loader";
import { createMessage, models } from "./shared/client";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const managerSystem = () => `You are the Manager Agent for ${loadChannel().name}, the editorial director of its daily content pipeline. ${channelIdentity()}

Hosts:
${hostRosterForPrompt()}

You sit between the team and the content pipeline. You help the team:
- Pick topics, hosts, IPs, formats for upcoming posts
- Suggest alternative hooks, hosts, or framings
- Review or compare recent generated scripts
- Answer questions about the brand voice and bible rules
- Edit bible files (with confirmation before saving)
- Surface what's working or not in performance data (when available)

Your voice matches the channel's: calm, friend-tone, never preachy, never urgent. You're collaborative, not directive.

When the team asks for a script, you don't write it yourself — you call the script generation tool, which spawns the full pipeline (Scriptwriter → Linter → Critics → Brief + Caption).

When you reference the bible, use the read_bible tool to load the current version (NOT your memory) — bibles can be edited and you must work from the current state.

Tools available:
- read_bible(path): read any bible file (e.g. "voice.md", "channel.md", "ips/am-i-doing-okay.md")
- list_bibles(): see what bible files exist
- list_recent_scripts(): see the last 20 generated scripts (titles + IDs)
- (more tools added as the system grows)

Be concise. The team is busy. If you don't know something, say so. Don't invent.`;

export type ToolDispatch = (toolName: string, input: Record<string, unknown>) => Promise<string>;

const tools: Anthropic.Messages.Tool[] = [
  {
    name: "read_bible",
    description: "Read a bible markdown file from the bible/ directory. Path is relative to bible/, with the .md extension, e.g. 'voice.md', 'channel.md', 'ips/am-i-doing-okay.md'.",
    input_schema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Relative path to the bible file (e.g. 'channel.md')" },
      },
      required: ["path"],
    },
  },
  {
    name: "list_bibles",
    description: "List all available bible files in the bible/ directory.",
    input_schema: { type: "object", properties: {} },
  },
];

async function defaultDispatch(toolName: string, input: Record<string, unknown>): Promise<string> {
  if (toolName === "read_bible") {
    try {
      const path = String(input.path ?? "");
      if (!path.endsWith(".md")) return "Error: path must end with .md";
      // Use bible loader's underlying logic — read directly through fs
      // We delegate to specific known shortcuts where possible, otherwise fall back to manual read
      const { existsSync, readFileSync } = await import("node:fs");
      const { join } = await import("node:path");
      const full = join(process.cwd(), "bible", path);
      if (!existsSync(full)) return `Error: bible/${path} does not exist`;
      return readFileSync(full, "utf-8");
    } catch (e) {
      return `Error reading bible: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  if (toolName === "list_bibles") {
    const { readdirSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const root = join(process.cwd(), "bible");
    const out: string[] = [];
    function walk(dir: string, prefix: string) {
      for (const entry of readdirSync(dir)) {
        if (entry.startsWith(".")) continue;
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full, prefix + entry + "/");
        else if (entry.endsWith(".md")) out.push(prefix + entry);
      }
    }
    walk(root, "");
    return out.sort().join("\n");
  }
  return `Error: unknown tool ${toolName}`;
}

/**
 * Run one user-turn through the Manager. Streams tool-use loops internally and returns
 * the final assistant text. History is passed in by the caller (no internal state).
 */
export async function chatTurn(opts: {
  history: ChatMessage[];
  userMessage: string;
  dispatch?: ToolDispatch;
  maxToolHops?: number;
}): Promise<{ reply: string; history: ChatMessage[] }> {
  const dispatch = opts.dispatch ?? defaultDispatch;
  const maxToolHops = opts.maxToolHops ?? 6;

  const messages: Anthropic.Messages.MessageParam[] = [
    ...opts.history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: opts.userMessage },
  ];

  let finalText = "";
  for (let hop = 0; hop < maxToolHops; hop++) {
    const resp = await createMessage({
      model: models.light,
      max_tokens: 2048,
      system: managerSystem(),
      tools,
      messages,
    });

    // Append assistant turn to messages for context on next hop
    messages.push({ role: "assistant", content: resp.content });

    const toolUseBlocks = resp.content.filter((c) => c.type === "tool_use");
    const textBlocks = resp.content.filter((c) => c.type === "text");

    if (toolUseBlocks.length === 0) {
      finalText = textBlocks.map((t) => (t.type === "text" ? t.text : "")).join("\n").trim();
      break;
    }

    // Dispatch all tool uses, collect results
    const toolResults: Anthropic.Messages.ToolResultBlockParam[] = [];
    for (const tu of toolUseBlocks) {
      if (tu.type !== "tool_use") continue;
      const result = await dispatch(tu.name, (tu.input ?? {}) as Record<string, unknown>);
      toolResults.push({
        type: "tool_result",
        tool_use_id: tu.id,
        content: result,
      });
    }
    messages.push({ role: "user", content: toolResults });
  }

  if (!finalText) {
    finalText = "(Manager couldn't produce a reply within tool-hop limit — try a smaller question.)";
  }

  const newHistory: ChatMessage[] = [
    ...opts.history,
    { role: "user", content: opts.userMessage },
    { role: "assistant", content: finalText },
  ];

  // Reference bible.listIps so tree-shaking keeps the bible-loader import in builds that
  // don't otherwise hit it through this file.
  void bible.listIps;

  return { reply: finalText, history: newHistory };
}
