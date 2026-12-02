import { loadChannel } from "@/config/channel";
import type { LinterResult, LinterViolation, ScriptOutput } from "./shared/types";

// Hard-fail regexes — these block the script entirely
const HARD_FAIL_REGEXES: Array<{ rule: string; regex: RegExp; detail: string }> = [
  // Punctuation tells — the loudest AI signals in 2026
  { rule: "punct-em-dash", regex: /—/, detail: "Em dash '—' is the #1 AI writing tell. Use period, comma, 'and', 'but', or parens." },
  { rule: "punct-en-dash", regex: /–/, detail: "En dash '–' as a sentence break is an AI tic. Use a period or hyphen." },
  { rule: "punct-ellipsis", regex: /…/, detail: "Single-character ellipsis '…' is an AI tic. Use three periods or end the sentence." },

  // Hedge adverbs (anti-ai-tells.md A)
  { rule: "hedge-essentially", regex: /\bessentially\b/i, detail: "AI-tell hedge: 'essentially'" },
  { rule: "hedge-fundamentally", regex: /\bfundamentally\b/i, detail: "AI-tell hedge: 'fundamentally'" },
  { rule: "hedge-of-course", regex: /\bof course\b/i, detail: "AI-tell preamble: 'of course'" },
  { rule: "hedge-worth-noting", regex: /\bit'?s worth noting\b/i, detail: "AI-tell preamble: 'it's worth noting'" },
  { rule: "hedge-importantly", regex: /\bimportantly\b/i, detail: "AI-tell hedge: 'importantly'" },
  { rule: "hedge-notably", regex: /\bnotably\b/i, detail: "AI-tell hedge: 'notably'" },
  { rule: "hedge-naturally", regex: /\bnaturally\b/i, detail: "AI-tell hedge: 'naturally'" },
  { rule: "hedge-crucially", regex: /\bcrucially\b/i, detail: "AI-tell hedge: 'crucially'" },
  { rule: "hedge-indeed", regex: /\bindeed\b/i, detail: "AI-tell hedge: 'indeed'" },
  { rule: "essay-moreover", regex: /\bmoreover\b/i, detail: "Essay connective: 'moreover'" },
  { rule: "essay-furthermore", regex: /\bfurthermore\b/i, detail: "Essay connective: 'furthermore'" },
  { rule: "essay-additionally", regex: /\badditionally\b/i, detail: "Essay connective: 'additionally'" },
  { rule: "essay-however-opener", regex: /^However,/m, detail: "Essay-opener: 'However,'" },

  // Conclusion verbs (anti-ai-tells.md C)
  { rule: "concl-demonstrates", regex: /\bdemonstrates?\b/i, detail: "Conclusion verb: 'demonstrates'" },
  { rule: "concl-showcases", regex: /\bshowcases?\b/i, detail: "Conclusion verb: 'showcases'" },
  { rule: "concl-highlights", regex: /\bhighlights?\b/i, detail: "Conclusion verb: 'highlights'" },
  { rule: "concl-illustrates", regex: /\billustrates?\b/i, detail: "Conclusion verb: 'illustrates'" },
  { rule: "concl-encompasses", regex: /\bencompasses?\b/i, detail: "Conclusion verb: 'encompasses'" },
  { rule: "concl-constitutes", regex: /\bconstitutes?\b/i, detail: "Conclusion verb: 'constitutes'" },
  { rule: "concl-underscores", regex: /\bunderscores?\b/i, detail: "Conclusion verb: 'underscores'" },

  // Encyclopedic openers (anti-ai-tells.md D)
  { rule: "open-todays", regex: /\bin today'?s (world|economy|market)\b/i, detail: "Encyclopedic open: 'In today's...'" },
  { rule: "open-when-it-comes", regex: /\bwhen it comes to\b/i, detail: "Encyclopedic open: 'When it comes to'" },
  { rule: "open-reality-is", regex: /\bthe reality is\b/i, detail: "AI preamble: 'The reality is'" },
  { rule: "open-truth-is", regex: /\bthe truth is\b/i, detail: "AI preamble: 'The truth is'" },
  { rule: "open-many-people", regex: /\b(many|most|some|a lot of|a few|several|lots of) people\b/i, detail: "Generic anchor: 'many/most/some people'" },

  // Anti-patterns C — Preachy openers
  { rule: "preachy-listicle", regex: /\b(here are|here'?s) (the )?\d+ (things|reasons|ways|rules|tips)\b/i, detail: "Preachy listicle opener" },
  { rule: "preachy-must-know", regex: /\b\d+ things you (must|need to|should) (know|do)\b/i, detail: "Preachy listicle: 'N things you must know'" },
  { rule: "preachy-most-dont", regex: /\bmost people don'?t (know|realize|understand)\b/i, detail: "Vague flex: 'most people don't know'" },
  { rule: "preachy-today-teach", regex: /\btoday (I'?m going to|let'?s|we'?ll) (teach|talk about|explore|cover|look at)\b/i, detail: "YouTube-brain opener" },
  { rule: "preachy-blow-mind", regex: /\bI'?m about to blow your mind\b/i, detail: "Preachy hype opener" },
  { rule: "preachy-earning-not-doing", regex: /\bif you'?re earning ₹?[\w,.]+ (lpa|lakh|crore).*not doing\b/i, detail: "Saturated 2025-26 hook" },
  { rule: "preachy-parents-wrong", regex: /\byour parents were wrong about money\b/i, detail: "Generational-bait" },

  // Dead hook patterns (anti-patterns.md C.1)
  { rule: "dead-pov-template", regex: /\bPOV:?\s*you'?re \d+/i, detail: "Dead hook: POV template (Anushka Rathod 2023)" },
  { rule: "dead-dad-retirement", regex: /\bmy dad worked \d+ years/i, detail: "Dead hook: dad-retirement contrast (saturated in the niche)" },

  // Sales/marketing CTAs (anti-patterns.md B)
  { rule: "cta-dm", regex: /\bdm (me|us)\b/i, detail: "Banned CTA: 'DM me/us'" },
  { rule: "cta-link-bio", regex: /\blink in bio\b/i, detail: "Banned CTA: 'link in bio'" },
  { rule: "cta-tap", regex: /\btap (the|below|the link)\b/i, detail: "Banned CTA: 'tap the/below'" },
  { rule: "cta-save-later", regex: /\bsave (this|it) for later\b/i, detail: "Algorithmic begging CTA" },
  { rule: "cta-smash", regex: /\b(smash|hit) (that|the) (follow|like|subscribe)\b/i, detail: "Banned hype CTA" },
  { rule: "cta-dont-forget", regex: /\bdon'?t forget to (follow|subscribe|like)\b/i, detail: "Banned CTA" },
  { rule: "cta-comment-below", regex: /\bcomment (below|down below|your)/i, detail: "Engagement-bait CTA" },

  // Self-help poison (voice.md banned closings)
  { rule: "selfhelp-got-this", regex: /\byou'?ve got this\b/i, detail: "Self-help close: 'you've got this'" },
  { rule: "selfhelp-believe", regex: /\bbelieve in yourself\b/i, detail: "Self-help close: 'believe in yourself'" },
  { rule: "selfhelp-enough", regex: /\byou'?re enough\b/i, detail: "Self-help close: 'you're enough'" },
  { rule: "selfhelp-limitless", regex: /\blimitless potential\b/i, detail: "Self-help phrase" },
  { rule: "selfhelp-achieve-dreams", regex: /\bachieve your dreams\b/i, detail: "Self-help phrase" },

  // Essay-wrap closings
  { rule: "essay-key-takeaway", regex: /\bthe key takeaway is\b/i, detail: "Essay-conclusion: 'the key takeaway is'" },
  { rule: "essay-in-summary", regex: /\b(in summary|to summarize|to sum up)\b/i, detail: "Essay-conclusion" },
  { rule: "essay-remember", regex: /\bremember:?\s*$/im, detail: "Preachy closing: 'Remember…'" },

  // Outcome promises / urgency
  { rule: "urgency-stop-investing", regex: /\bstop (investing in|buying) /i, detail: "STOP-bait urgency" },
  { rule: "urgency-make-rich", regex: /\bI'?m going to make you rich\b/i, detail: "Outcome promise" },

  // Brand-push (anti-patterns.md A): built per run from channel.md brand_terms, see brandRules()

  // Tell-don't-show
  { rule: "tell-kicker", regex: /\bhere'?s the kicker\b/i, detail: "Telling instead of showing" },
  { rule: "tell-interesting", regex: /\bwhat'?s interesting is\b/i, detail: "Telling instead of showing" },
  { rule: "tell-important-note", regex: /\bit'?s important to note\b/i, detail: "Pre-emptive preamble" },

  // Pre-emptive objection
  { rule: "preempt-might-ask", regex: /\bnow,? you might (ask|wonder|think)\b/i, detail: "Pre-emptive objection handling" },
  { rule: "preempt-while-true", regex: /\bwhile it'?s true that\b/i, detail: "Pre-emptive objection handling" },
];

const SOFT_WARN_REGEXES: Array<{ rule: string; regex: RegExp; detail: string }> = [
  { rule: "cliche-compound-8th-wonder", regex: /\bcompound interest is the 8th wonder\b/i, detail: "Einstein cliché" },
  { rule: "cliche-pay-yourself", regex: /\bpay yourself first\b/i, detail: "Kiyosaki cliché" },
  { rule: "cliche-time-market", regex: /\bdon'?t (try to )?time the market\b/i, detail: "Tired cliché" },
  { rule: "cliche-multiple-streams", regex: /\bmultiple (sources|streams) of income\b/i, detail: "Hustle-bro cliché" },
  { rule: "cliche-money-work", regex: /\bmake your money work for you\b/i, detail: "LinkedIn-finance cliché" },
];

/**
 * Full text used for content checks (regex patterns, anchor detection, etc.).
 * Includes hook/cover/settle because we want to catch banned phrases ANYWHERE
 * they appear. Duplicates are fine for regex matching.
 */
function getFullScriptText(script: ScriptOutput): string {
  return [
    script.cover_text,
    script.hook,
    ...script.beats.map((b) => b.line),
    script.settle_line,
  ].join("\n");
}

/**
 * Word count for length validation — counts spoken content ONLY (the beats array).
 * `hook` is almost always duplicated as `beats[0].line`, and `settle_line` is
 * often duplicated as the final beat. Cover text is a visual overlay, not spoken.
 * Counting beats only avoids double-counting.
 */
function getSpokenText(script: ScriptOutput): string {
  return script.beats.map((b) => b.line).join("\n");
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** One hard-fail rule per brand term in bible/channel.md (brand_terms). */
function brandRules(): Array<{ rule: string; regex: RegExp; detail: string }> {
  let terms: string[] = [];
  try {
    terms = loadChannel().brand_terms;
  } catch {
    return []; // no channel.md (e.g. linter used standalone): skip brand checks
  }
  return terms.map((term) => ({
    rule: `brand-${term.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    regex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
    detail: `Brand term "${term}" mentioned in script body (use a brand_drop tag if intentional)`,
  }));
}

export function lint(script: ScriptOutput, opts: { mode: "punch" | "narrative" }): LinterResult {
  const hardFails: LinterViolation[] = [];
  const softWarns: LinterViolation[] = [];

  const fullText = getFullScriptText(script);

  // Regex passes
  for (const r of [...HARD_FAIL_REGEXES, ...brandRules()]) {
    const match = fullText.match(r.regex);
    if (match) {
      hardFails.push({
        severity: "hard_fail",
        rule: r.rule,
        location: `match: "${match[0]}"`,
        detail: r.detail,
      });
    }
  }

  for (const r of SOFT_WARN_REGEXES) {
    const match = fullText.match(r.regex);
    if (match) {
      softWarns.push({
        severity: "soft_warn",
        rule: r.rule,
        location: `match: "${match[0]}"`,
        detail: r.detail,
      });
    }
  }

  // Structural rules

  // Hook length. Allow either one settle-style sentence OR a short two-beat "intro / cold open"
  // (e.g. "₹12,000 a month, part-time. Here's where I'd start."). Block rambling.
  if (script.hook) {
    const hookSentences = (script.hook.match(/[.!?]/g) ?? []).length;
    const hookWords = countWords(script.hook);
    if (hookSentences > 2) {
      hardFails.push({
        severity: "hard_fail",
        rule: "structural-hook-too-many-sentences",
        location: "script.hook",
        detail: "Hook is more than 2 sentences. Keep it to one settle line, or a short 2-beat intro.",
      });
    } else if (hookSentences === 2 && hookWords > 18) {
      hardFails.push({
        severity: "hard_fail",
        rule: "structural-hook-intro-too-long",
        location: "script.hook",
        detail: `A two-sentence (intro/cold-open) hook must be short and punchy (~16 words max); this is ${hookWords}.`,
      });
    }
  }

  // Cover text length
  const coverWords = countWords(script.cover_text);
  if (coverWords > 7) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-cover-too-long",
      location: "script.cover_text",
      detail: `Cover text has ${coverWords} words (max 7)`,
    });
  }

  // Cover must contain a number, a name, or a contradiction (heuristic: number or capitalized proper noun)
  const hasNumberOrName = /\d|₹|[A-Z][a-z]+/.test(script.cover_text);
  if (!hasNumberOrName) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-cover-weak",
      location: "script.cover_text",
      detail: "Cover text must contain a number, a name, or a specific anchor",
    });
  }

  // Save beat must exist
  if (!script.save_beat?.time || !script.save_beat?.what) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-no-save-beat",
      location: "script.save_beat",
      detail: "Save beat (time + description) is required",
    });
  }

  // On-screen text beats required
  if (!script.on_screen_text_beats || script.on_screen_text_beats.length === 0) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-no-onscreen-text",
      location: "script.on_screen_text_beats",
      detail: "At least one on-screen text beat is required",
    });
  }

  // Audio strategy declared
  if (!script.audio_strategy) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-no-audio-strategy",
      location: "script.audio_strategy",
      detail: "audio_strategy must be 'original' or 'trending'",
    });
  }

  // Word count per mode — count SPOKEN content only (beats), not duplicated hook/settle.
  const wordCount = countWords(getSpokenText(script));
  if (opts.mode === "punch" && (wordCount < 35 || wordCount > 65)) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-wordcount-punch",
      location: "full script",
      detail: `Punch mode spoken word count is ${wordCount} (must be 35-65)`,
    });
  }
  if (opts.mode === "narrative" && (wordCount < 75 || wordCount > 130)) {
    hardFails.push({
      severity: "hard_fail",
      rule: "structural-wordcount-narrative",
      location: "full script",
      detail: `Narrative mode word count is ${wordCount} (must be 75-130)`,
    });
  }

  // Specific number anywhere in script
  const hasSpecificNumber = /₹\s*[\d,]+|\b\d+\s*(%|lakh|cr|crore|lpa|k|thousand)\b/i.test(fullText);
  if (!hasSpecificNumber) {
    softWarns.push({
      severity: "soft_warn",
      rule: "anchor-no-number",
      location: "full script",
      detail: "No specific rupee number, percentage, or lakh/cr figure detected",
    });
  }

  // Personal anchor — must contain at least one I/my/we/me, OR a named proper noun
  // (a capitalized word that's NOT at sentence start — sentence-initial caps are too loose).
  const hasFirstPerson = /\b(I|my|me|we|us|our)\b/.test(fullText);
  // Find capitalized words preceded by a lowercase word + space (i.e. mid-sentence proper nouns).
  // This avoids treating "Returns" at the start of a sentence as a named entity.
  const hasMidSentenceProperNoun = /[a-z]\s+[A-Z][a-z]+\b/.test(fullText);
  if (!hasFirstPerson && !hasMidSentenceProperNoun) {
    hardFails.push({
      severity: "hard_fail",
      rule: "anchor-no-personal",
      location: "full script",
      detail: "No personal anchor (no I/my/we and no named entity mid-sentence)",
    });
  }

  // I-overuse (anti-patterns.md C.4 — cap at 8 per script)
  const iCount = (fullText.match(/\b(I|my|me)\b/g) ?? []).length;
  if (iCount > 8) {
    softWarns.push({
      severity: "soft_warn",
      rule: "i-overuse",
      location: "full script",
      detail: `I/my/me count is ${iCount} (cap is 8 — risk of audience exhaustion)`,
    });
  }

  // COMPLEXITY — over-long spoken sentences (the #1 reason scripts feel "complicated").
  // A Reel line should be sayable in one breath. Hard-fail genuine run-ons so the revision
  // loop forces a rewrite into short, plain sentences.
  const spokenSentences = getSpokenText(script)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const longSentence = spokenSentences.find((s) => countWords(s) > 28);
  if (longSentence) {
    hardFails.push({
      severity: "hard_fail",
      rule: "complexity-long-sentence",
      location: `"${longSentence.slice(0, 60)}…"`,
      detail: `A spoken sentence runs ${countWords(longSentence)} words. Reel lines must be short and sayable in one breath (aim 8-14 words). Break it into shorter sentences a real person would actually speak.`,
    });
  }

  // COMPLEXITY — too much heavy finance jargon (we write for people who feel lost, not traders).
  // Soft warn (carried into the revision notes) listing the terms to translate into plain words.
  const HEAVY_JARGON = [
    "indexation", "expense ratio", "xirr", "cagr", "aum", "basis points", "asset allocation",
    "rupee cost averaging", "yield to maturity", "arbitrage", "derivatives", "hedging", "drawdown",
    "standard deviation", "sharpe ratio", "ltcg", "stcg", "duration risk", "credit risk",
    "net asset value", "systematic withdrawal", "exit load", "expense ratio",
  ];
  const jargonHits = [
    ...new Set(
      HEAVY_JARGON.filter((j) =>
        new RegExp(`\\b${j.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(fullText),
      ),
    ),
  ];
  if (jargonHits.length >= 3) {
    softWarns.push({
      severity: "soft_warn",
      rule: "too-technical",
      location: `jargon: ${jargonHits.join(", ")}`,
      detail: `${jargonHits.length} heavy finance terms used. We write for first-time earners, not traders. Translate each into plain words ("indexation" → "the rule that used to lower your tax on gains") or cut it.`,
    });
  }

  // Round-number flag (>2 round numbers without specific anchors)
  const roundNumbers = (fullText.match(/₹\s*(1|10|50|100)\s*(lakh|cr|crore|lpa|k)/gi) ?? []).length;
  const specificNumbers = (fullText.match(/₹\s*\d{1,3}([,.]\d{2,3})+|\b\d+\.\d+/g) ?? []).length;
  if (roundNumbers > 2 && specificNumbers === 0) {
    softWarns.push({
      severity: "soft_warn",
      rule: "round-numbers",
      location: "full script",
      detail: `${roundNumbers} round numbers with no specific anchors`,
    });
  }

  return {
    passed: hardFails.length === 0,
    hardFails,
    softWarns,
  };
}
