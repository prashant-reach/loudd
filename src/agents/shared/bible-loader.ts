import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

import { BIBLE_ROOT } from "@/config/channel";

// BIBLE_ROOT resolves from process.cwd(), which works in local dev (project root)
// and on Vercel serverless (bible/** is bundled via outputFileTracingIncludes in
// next.config.js). Override the folder with BIBLE_DIR.

function read(relPath: string): string {
  const full = join(BIBLE_ROOT, relPath);
  if (!existsSync(full)) {
    throw new Error(`Bible file not found: ${relPath} (looked in ${full})`);
  }
  return readFileSync(full, "utf-8");
}

export const bible = {
  voice: () => read("voice.md"),
  antiPatterns: () => read("anti-patterns.md"),
  antiAiTells: () => read("anti-ai-tells.md"),
  platformNotes: () => read("platform-notes.md"),
  competitors: () => read("competitors.md"),

  host: (slug: string) => read(`hosts/${slug}.md`),

  channel: () => read("channel.md"),

  format: (slug: string) => read(`formats/${slug}.md`),
  formatIndex: () => read("formats/_index.md"),

  ip: (slug: string) => read(`ips/${slug}.md`),
  ipIndex: () => read("ips/_index.md"),

  critic: (slug: "insta-expert" | "anxious-viewer") => read(`critics/${slug}.md`),

  listIps: (): string[] =>
    readdirSync(join(BIBLE_ROOT, "ips"))
      .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
      .map((f) => f.replace(/\.md$/, "")),

  listFormats: (): string[] =>
    readdirSync(join(BIBLE_ROOT, "formats"))
      .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
      .map((f) => f.replace(/\.md$/, "")),
};
