#!/usr/bin/env tsx
import { hostSlugs, isHostSlug, loadChannel } from "@/config/channel";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { runPipeline } from "../agents/manager";
import { bible } from "../agents/shared/bible-loader";
import type { HostSlug, Mode, ScriptInput } from "../agents/shared/types";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_ROOT = join(__dirname, "..", "..", "generated");

function arg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1 || idx === process.argv.length - 1) return undefined;
  return process.argv[idx + 1];
}

function requireArg(name: string): string {
  const v = arg(name);
  if (!v) {
    console.error(`Missing required arg: --${name}`);
    process.exit(1);
  }
  return v;
}

function usage(): never {
  const ips = bible.listIps().join(", ");
  const formats = bible.listFormats().join(", ");
  console.log(`
Usage:
  pnpm cli:generate -- \\
    --topic "Should I worry that my SIP returns have been flat for 18 months?" \\
    --host ${hostSlugs()[0]} \\
    --ip should-i-worry-about-this \\
    --format handwritten-screen-share \\
    --mode narrative \\
    [--notes "additional context for the scriptwriter"]

Hosts:   ${hostSlugs().join(" | ")}
Modes:   punch | narrative
IPs:     ${ips}
Formats: ${formats}
`);
  process.exit(1);
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) usage();

  const topic = requireArg("topic");
  const host = requireArg("host") as HostSlug;
  const ipSlug = requireArg("ip");
  const formatSlug = requireArg("format");
  const mode = requireArg("mode") as Mode;
  const notes = arg("notes");

  if (!isHostSlug(host)) {
    console.error(`Invalid host: ${host}. Available: ${hostSlugs().join(", ")}`);
    process.exit(1);
  }
  if (!["punch", "narrative"].includes(mode)) {
    console.error(`Invalid mode: ${mode}`);
    process.exit(1);
  }
  if (!bible.listIps().includes(ipSlug)) {
    console.error(`Invalid IP: ${ipSlug}. Available: ${bible.listIps().join(", ")}`);
    process.exit(1);
  }
  if (!bible.listFormats().includes(formatSlug)) {
    console.error(`Invalid format: ${formatSlug}. Available: ${bible.listFormats().join(", ")}`);
    process.exit(1);
  }

  const input: ScriptInput = { topic, host, ipSlug, formatSlug, mode, notes };

  console.log(`\n=== ${loadChannel().name} · Content Bundle Generator ===\n`);
  console.log(`Topic:  ${topic}`);
  console.log(`Host:   ${host}`);
  console.log(`IP:     ${ipSlug}`);
  console.log(`Format: ${formatSlug}`);
  console.log(`Mode:   ${mode}\n`);

  const startedAt = Date.now();
  const bundle = await runPipeline(input, {
    onStep: (step, detail) => {
      const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`[${elapsed}s] ${step}${detail ? ` — ${detail}` : ""}`);
    },
  });

  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = join(OUTPUT_ROOT, `${ts}_${host}_${ipSlug}`);
  mkdirSync(dir, { recursive: true });

  writeFileSync(join(dir, "bundle.json"), JSON.stringify(bundle, null, 2));
  writeFileSync(join(dir, "script.md"), renderScriptMarkdown(bundle));
  writeFileSync(join(dir, "editor-brief.md"), renderEditorBriefMarkdown(bundle));
  writeFileSync(join(dir, "caption.md"), renderCaptionMarkdown(bundle));
  writeFileSync(join(dir, "critique.md"), renderCritiqueMarkdown(bundle));
  writeFileSync(join(dir, "linter.md"), renderLinterMarkdown(bundle));

  console.log(`\n✓ Bundle written to: ${dir}`);
  console.log(`  - script.md, editor-brief.md, caption.md, critique.md, linter.md, bundle.json`);
  console.log(`\nLinter: ${bundle.linter.passed ? "PASS" : "FAIL"} (${bundle.linter.hardFails.length} hard fails, ${bundle.linter.softWarns.length} warnings)`);
  console.log(`Critics: ${bundle.critics.map((c) => `${c.critic}=${c.verdict}`).join(", ")}`);
  console.log(`Ready for human review: ${bundle.ready_for_human_review ? "YES" : "NO"}`);
}

function renderScriptMarkdown(b: { script: import("../agents/shared/types.js").ScriptOutput; input: ScriptInput }): string {
  const s = b.script;
  return `# Script — ${b.input.topic}

**Host**: ${b.input.host}  |  **IP**: ${b.input.ipSlug}  |  **Format**: ${b.input.formatSlug}  |  **Mode**: ${b.input.mode}  |  **Words**: ~${s.word_count_estimate}

## Cover frame
- Text: **"${s.cover_text}"**
- Face position: ${s.cover_face_position}
- Audio: ${s.audio_strategy}

## Hook (0–1.7s)
> ${s.hook}

## Beats
${s.beats.map((bt) => `- **[${bt.time}] ${bt.speaker}**: ${bt.line}`).join("\n")}

## On-screen text
${s.on_screen_text_beats.map((t) => `- [${t.time}] (${t.style}) "${t.text}"`).join("\n")}

## Save beat
[${s.save_beat.time}] ${s.save_beat.what}

## Settle line
> ${s.settle_line}
`;
}

function renderEditorBriefMarkdown(b: { editorBrief: import("../agents/shared/types.js").EditorBriefOutput; input: ScriptInput }): string {
  const e = b.editorBrief;
  return `# Editor Brief

**Format**: ${e.format}

## Shot list
${e.shot_list.map((s) => `- **[${s.time}]** ${s.shot}\n  - ${s.notes}`).join("\n")}

## B-roll
${e.b_roll.length === 0 ? "_None (format prohibits B-roll)._" : e.b_roll.map((b) => `- ${b}`).join("\n")}

## On-screen text
${e.on_screen_text.map((t) => `- [${t.time}] (${t.style}) "${t.text}"`).join("\n")}

## Subtitles
${e.subtitle_style}

## Music
${e.music_vibe}

## Cuts / pacing
${e.cuts}

## References
${e.references.length === 0 ? "_None._" : e.references.map((r) => `- ${r}`).join("\n")}

## Redactions
${e.redactions.length === 0 ? "_None._" : e.redactions.map((r) => `- ${r}`).join("\n")}
`;
}

function renderCaptionMarkdown(b: { caption: import("../agents/shared/types.js").CaptionOutput }): string {
  const c = b.caption;
  return `# Captions

${c.variants.map((v, i) => `## Variant ${i + 1} — ${v.angle}\n\n${v.text}`).join("\n\n")}

## Hashtags
${c.hashtags.join(" ")}

${c.disclaimer ? `## Disclaimer\n${c.disclaimer}` : ""}
`;
}

function renderCritiqueMarkdown(b: { critics: import("../agents/shared/types.js").CriticReport[] }): string {
  return b.critics
    .map((c) => `# ${c.critic === "insta-expert" ? "InstaExpert" : "AnxiousViewer"} — verdict: **${c.verdict}**\n\n${c.body}`)
    .join("\n\n---\n\n");
}

function renderLinterMarkdown(b: { linter: import("../agents/shared/types.js").LinterResult }): string {
  const l = b.linter;
  return `# Linter — ${l.passed ? "PASS" : "FAIL"}

## Hard fails (${l.hardFails.length})
${l.hardFails.length === 0 ? "_None._" : l.hardFails.map((v) => `- [${v.rule}] ${v.detail}\n  - ${v.location}`).join("\n")}

## Soft warnings (${l.softWarns.length})
${l.softWarns.length === 0 ? "_None._" : l.softWarns.map((v) => `- [${v.rule}] ${v.detail}\n  - ${v.location}`).join("\n")}
`;
}

main().catch((err) => {
  console.error("\n✗ Pipeline failed:");
  console.error(err);
  process.exit(1);
});
