import { generateCaption } from "./caption-writer";
import { critiqueAnxiousViewer } from "./critics/anxious-viewer";
import { critiqueInstaExpert } from "./critics/insta-expert";
import { generateEditorBrief } from "./editor-brief";
import { lint } from "./linter";
import { generateScript } from "./scriptwriter";
import type { CriticReport, FullBundle, LinterResult, ScriptInput, ScriptOutput } from "./shared/types";

export interface PipelineOptions {
  /** Max linter-driven revisions of the script. Default 2. */
  maxLinterRevisions?: number;
  /** Max critic-driven revisions after linter passes. Default 1. */
  maxCriticRevisions?: number;
  onStep?: (step: string, detail?: string) => void;
}

/**
 * Pipeline:
 *   1. Scriptwriter drafts v1
 *   2. Linter checks → if hard fails, revise (up to maxLinterRevisions); the linter
 *      violations are fed back to scriptwriter as notes
 *   3. Critics (InstaExpert + AnxiousViewer) run in parallel on the linter-clean script
 *   4. If either critic says "revise" or "kill", feed their bodies back to scriptwriter
 *      for one more pass, then re-run critics (up to maxCriticRevisions)
 *   5. Once critics ship (or budget exhausted), generate brief + caption in parallel
 *   6. Persist via bundles.saveBundle (done by caller)
 */
export async function runPipeline(input: ScriptInput, opts: PipelineOptions = {}): Promise<FullBundle> {
  const log = opts.onStep ?? (() => {});
  const maxLinterRevisions = opts.maxLinterRevisions ?? 2;
  const maxCriticRevisions = opts.maxCriticRevisions ?? 1;

  // Step 1+2: Scriptwriter + linter loop
  log("scriptwriter", "drafting v1");
  let script: ScriptOutput = await generateScript(input);
  let linter: LinterResult = lint(script, { mode: input.mode });

  let linterRev = 0;
  while (!linter.passed && linterRev < maxLinterRevisions) {
    linterRev++;
    log("scriptwriter", `linter revision ${linterRev} (${linter.hardFails.length} hard fails)`);
    // Include soft warns too (jargon, clichés) so they get cleaned in the same pass.
    const failsReport = [...linter.hardFails, ...linter.softWarns]
      .map((v) => `- [${v.rule}] ${v.detail} (${v.location})`)
      .join("\n");
    script = await generateScript({
      ...input,
      notes: [
        input.notes ?? "",
        "",
        "PREVIOUS ATTEMPT FAILED LINTER. Fix these specific violations and re-submit:",
        failsReport,
        "",
        "Important reminder: ZERO em dashes (—), zero 'One.'/'Two.' enumerations, zero hedge adverbs.",
      ]
        .filter(Boolean)
        .join("\n"),
    });
    linter = lint(script, { mode: input.mode });
  }

  // Step 3: Run critics in parallel
  log("critics", "v1: running insta-expert + anxious-viewer");
  let critics: CriticReport[] = await Promise.all([critiqueInstaExpert(script, input.host), critiqueAnxiousViewer(script, input.host)]);

  // Step 4: Critic-driven revision loop
  let criticRev = 0;
  while (criticRev < maxCriticRevisions && critics.some((c) => c.verdict !== "ship")) {
    criticRev++;
    const reviseCritics = critics.filter((c) => c.verdict !== "ship");
    log("scriptwriter", `critic revision ${criticRev} (${reviseCritics.map((c) => c.critic).join(", ")} flagged)`);

    const criticNotes = reviseCritics
      .map((c) => `[${c.critic}: ${c.verdict}]\n${c.body}`)
      .join("\n\n---\n\n");

    script = await generateScript({
      ...input,
      notes: [
        input.notes ?? "",
        "",
        "PREVIOUS ATTEMPT was reviewed by the critics. Their feedback is below. Rewrite to address EVERY specific issue they flagged. Keep what worked, fix what didn't.",
        "",
        criticNotes,
        "",
        "Important reminder: ZERO em dashes (—), zero 'One.'/'Two.' enumerations, zero hedge adverbs. Pass the linter on first try.",
      ]
        .filter(Boolean)
        .join("\n"),
    });

    // Re-lint the revised version (in case the rewrite broke linter)
    linter = lint(script, { mode: input.mode });
    // Re-critique
    log("critics", `v${criticRev + 1}: re-running critics on revised script`);
    critics = await Promise.all([critiqueInstaExpert(script, input.host), critiqueAnxiousViewer(script, input.host)]);
  }

  // Step 5: Editor brief + caption in parallel
  log("brief+caption", "generating");
  const [editorBrief, caption] = await Promise.all([
    generateEditorBrief({ input, script }),
    generateCaption({ input, script }),
  ]);

  const anyKill = critics.some((c) => c.verdict === "kill");
  const ready = linter.passed && !anyKill;

  log("done", ready ? "ready for human review" : "needs attention before review");

  return {
    input,
    script,
    linter,
    critics,
    editorBrief,
    caption,
    ready_for_human_review: ready,
  };
}
