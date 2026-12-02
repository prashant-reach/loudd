import { hostSlugSchema } from "@/config/channel";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { NextResponse } from "next/server";
import { z } from "zod";

import { recordBibleEdit } from "@/lib/persistence/bible-history";

const BIBLE_ROOT = join(process.cwd(), "bible");

export const dynamic = "force-dynamic";

const Schema = z.object({
  host: hostSlugSchema,
  answers: z.object({
    dinnerPartyOpinions: z.string(),
    contrarianRule: z.string().optional(),
    canTalkHours: z.string().optional(),
    wouldNeverDo: z.string().optional(),

    decisionsWithNumbers: z.string(),
    mistakeOnCamera: z.string(),
    moneyGrowingUp: z.string().optional(),
    shiftMoment: z.string().optional(),

    phrasesISay: z.string(),
    analogyReach: z.string().optional(),
    annoyingTake: z.string().optional(),
    hinglishRatio: z.enum(["none", "light", "heavy"]).optional(),
    hinglishTrigger: z.string().optional(),

    happyToHost: z.string().optional(),
    neverAssignMe: z.string().optional(),
    rightToHost: z.string().optional(),

    flagshipSeries: z.string().optional(),
    questionLikeAnswering: z.string().optional(),
    contrarianIndiaPov: z.string().optional(),
  }),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const { host, answers } = parsed.data;
  const path = `hosts/${host}.md`;
  const full = join(BIBLE_ROOT, path);
  if (!full.startsWith(BIBLE_ROOT) || !existsSync(full)) {
    return NextResponse.json({ error: "Host bible not found" }, { status: 404 });
  }

  const existing = readFileSync(full, "utf-8");

  // Append a "Refined from questionnaire" section (or replace if already present)
  const REFINED_HEADER = "## Refined from questionnaire";
  const refinedBlock = [
    REFINED_HEADER,
    "",
    `> Last filled: ${new Date().toISOString()}`,
    "",
    "### Money positions",
    `- **Dinner-party opinions to defend**: ${answers.dinnerPartyOpinions}`,
    answers.contrarianRule ? `- **A mainstream rule I think is wrong**: ${answers.contrarianRule}` : "",
    answers.canTalkHours ? `- **Topic I could talk hours about without notes**: ${answers.canTalkHours}` : "",
    answers.wouldNeverDo ? `- **Topic I'd never do**: ${answers.wouldNeverDo}` : "",
    "",
    "### Lived experience",
    `- **Decisions with numbers**: ${answers.decisionsWithNumbers}`,
    `- **Mistake I'd put on camera**: ${answers.mistakeOnCamera}`,
    answers.moneyGrowingUp ? `- **Money growing up**: ${answers.moneyGrowingUp}` : "",
    answers.shiftMoment ? `- **Moment my view of money shifted**: ${answers.shiftMoment}` : "",
    "",
    "### Voice texture",
    `- **Phrases I say a lot**: ${answers.phrasesISay}`,
    answers.analogyReach ? `- **Analogy I reach for**: ${answers.analogyReach}` : "",
    answers.annoyingTake ? `- **Finance take that annoys me**: ${answers.annoyingTake}` : "",
    answers.hinglishRatio ? `- **Hinglish ratio**: ${answers.hinglishRatio}` : "",
    answers.hinglishTrigger ? `- **When I switch to Hindi**: ${answers.hinglishTrigger}` : "",
    "",
    "### Range",
    answers.happyToHost ? `- **Outside lived experience but happy to host**: ${answers.happyToHost}` : "",
    answers.neverAssignMe ? `- **Never assign me**: ${answers.neverAssignMe}` : "",
    answers.rightToHost ? `- **Topics I'd love to host but worry about**: ${answers.rightToHost}` : "",
    "",
    "### Signature angles",
    answers.flagshipSeries ? `- **One series I'd run**: ${answers.flagshipSeries}` : "",
    answers.questionLikeAnswering ? `- **Question I enjoy answering**: ${answers.questionLikeAnswering}` : "",
    answers.contrarianIndiaPov ? `- **Contrarian POV on the niche**: ${answers.contrarianIndiaPov}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  let newContent: string;
  const headerIdx = existing.indexOf(`\n${REFINED_HEADER}`);
  if (headerIdx >= 0) {
    // Replace existing section (assume it runs to next ## heading or EOF)
    const after = existing.slice(headerIdx + 1);
    const nextHeadingIdx = after.search(/\n##\s/);
    const sectionEnd = nextHeadingIdx >= 0 ? headerIdx + 1 + nextHeadingIdx : existing.length;
    newContent = existing.slice(0, headerIdx + 1) + refinedBlock + (sectionEnd < existing.length ? existing.slice(sectionEnd) : "\n");
  } else {
    newContent = existing.trimEnd() + "\n\n" + refinedBlock + "\n";
  }

  writeFileSync(full, newContent, "utf-8");
  await recordBibleEdit({
    path,
    content: newContent,
    editedBy: `questionnaire:${host}`,
    editReason: "Persona questionnaire filled",
  }).catch(() => {});

  return NextResponse.json({ ok: true, path });
}
