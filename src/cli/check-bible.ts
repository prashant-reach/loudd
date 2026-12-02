/**
 * Validates the bible folder so a broken channel setup fails fast, with a clear
 * message, instead of mid-generation. Run: pnpm check:bible
 *
 * Checks:
 *   - bible/channel.md exists and its frontmatter matches the schema
 *   - every bible/hosts/<slug>.md has valid frontmatter whose slug matches the filename
 *   - the core files every agent reads are present
 *   - there is at least one selectable IP and format
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { bible } from "@/agents/shared/bible-loader";
import { BIBLE_ROOT, loadChannel, loadHosts } from "@/config/channel";

const REQUIRED_FILES = [
  "channel.md",
  "voice.md",
  "anti-patterns.md",
  "anti-ai-tells.md",
  "platform-notes.md",
  "competitors.md",
  "ips/_index.md",
  "formats/_index.md",
  "critics/insta-expert.md",
  "critics/anxious-viewer.md",
];

const errors: string[] = [];
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

console.log(`Checking bible at ${BIBLE_ROOT}\n`);

for (const f of REQUIRED_FILES) {
  if (existsSync(join(BIBLE_ROOT, f))) ok(f);
  else errors.push(`Missing required file: bible/${f}`);
}

try {
  const c = loadChannel();
  ok(`channel: ${c.name}${c.handle ? ` (${c.handle})` : ""}, ${c.niche}, geo ${c.geo}`);
} catch (e) {
  errors.push(e instanceof Error ? e.message : String(e));
}

try {
  const hosts = loadHosts();
  ok(`hosts: ${hosts.map((h) => `${h.slug} (${h.name}, ${h.position})`).join(", ")}`);
} catch (e) {
  errors.push(e instanceof Error ? e.message : String(e));
}

try {
  const ips = bible.listIps();
  const formats = bible.listFormats();
  if (ips.length === 0) errors.push("No IPs found in bible/ips (files starting with _ are ignored).");
  else ok(`ips: ${ips.join(", ")}`);
  if (formats.length === 0) errors.push("No formats found in bible/formats.");
  else ok(`formats: ${formats.join(", ")}`);
} catch (e) {
  errors.push(e instanceof Error ? e.message : String(e));
}

if (errors.length) {
  console.error(`\n✗ ${errors.length} problem(s):\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log("\nBible looks good.");
