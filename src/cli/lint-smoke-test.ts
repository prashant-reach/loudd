#!/usr/bin/env tsx
/**
 * Linter smoke test — exercises hard fails, soft warns, and structural rules.
 * No LLM, no API key needed.
 *
 * Run: pnpm tsx src/cli/lint-smoke-test.ts
 */
import { lint } from "../agents/linter";
import type { ScriptOutput } from "../agents/shared/types";

interface TestCase {
  name: string;
  script: ScriptOutput;
  mode: "punch" | "narrative";
  expect: {
    passed: boolean;
    mustHaveHardFailRule?: string;
    mustHaveSoftWarnRule?: string;
  };
}

const passingScript: ScriptOutput = {
  cover_text: "Should I worry about my SIP?",
  cover_face_position: "right",
  audio_strategy: "original",
  hook: "A friend asked me last week if his flat SIP returns mean something is broken.",
  beats: [
    { time: "0-2s", speaker: "ravi", line: "A friend asked me last week if his flat SIP returns mean something is broken." },
    { time: "2-8s", speaker: "ravi", line: "Anuj has run his ELSS for 18 months. ₹4,200 a month. Returns at 3.2%." },
    { time: "8-15s", speaker: "ravi", line: "The number to look at is not return. It is what was on the table when he started." },
    { time: "15-30s", speaker: "ravi", line: "In 2009 I had ₹1.2 lakh in equity at Sprinklr. I checked the price every Monday. By 2014 I had stopped looking. That stop helped more than any single decision I made." },
    { time: "30-40s", speaker: "ravi", line: "Anuj is fine. The 18 months is the smallest part of the picture." },
  ],
  on_screen_text_beats: [
    { time: "0.5s", text: "18 months flat", style: "large-bold" },
    { time: "10s", text: "Compare to what?", style: "highlight" },
  ],
  save_beat: { time: "8-15s", what: "the actual question: compared to what?" },
  settle_line: "So no, probably fine. Check Anuj's question against yours.",
  word_count_estimate: 102,
  carousel_companion: true,
};

const aiTellsScript: ScriptOutput = {
  cover_text: "5 things you must know",
  cover_face_position: "center",
  audio_strategy: "original",
  hook: "Today we'll explore the fundamentals of long-term investing.",
  beats: [
    { time: "0-3s", speaker: "neel", line: "Essentially, when it comes to investing, there are three things you must know." },
    { time: "3-10s", speaker: "neel", line: "First, diversification. Second, time in market. Third, fees." },
    { time: "10-25s", speaker: "neel", line: "It's worth noting that most people don't understand this. The reality is, fundamentally, fees compound." },
    { time: "25-35s", speaker: "neel", line: "What's interesting is, the data demonstrates that fees of 1% over 30 years showcase massive opportunity cost." },
  ],
  on_screen_text_beats: [{ time: "1s", text: "5 RULES", style: "large-bold" }],
  save_beat: { time: "12s", what: "the three rules" },
  settle_line: "Remember: the key takeaway is that you've got this!",
  word_count_estimate: 95,
  carousel_companion: false,
};

const ctaScript: ScriptOutput = {
  cover_text: "Tax tip you need",
  cover_face_position: "left",
  audio_strategy: "original",
  hook: "Most people don't know this tax tip.",
  beats: [
    { time: "0-3s", speaker: "maya", line: "Most people don't know this tax tip." },
    { time: "3-15s", speaker: "maya", line: "I learned this from a friend, Anuj. He saved ₹47,000 with one simple move." },
    { time: "15-30s", speaker: "maya", line: "It works for anyone in the new regime making over ₹15 LPA." },
    { time: "30-40s", speaker: "maya", line: "DM me if you want the spreadsheet. Save this for later. Link in bio." },
  ],
  on_screen_text_beats: [{ time: "1s", text: "₹47,000 saved", style: "large-bold" }],
  save_beat: { time: "10s", what: "the move" },
  settle_line: "Smash that follow!",
  word_count_estimate: 88,
  carousel_companion: false,
};

const noAnchorScript: ScriptOutput = {
  cover_text: "Good question to ask",
  cover_face_position: "center",
  audio_strategy: "original",
  hook: "Some people wonder about returns.",
  beats: [
    { time: "0-3s", speaker: "neel", line: "Some people wonder about returns." },
    { time: "3-15s", speaker: "neel", line: "Returns are tricky to measure." },
    { time: "15-30s", speaker: "neel", line: "Different funds have different structures." },
    { time: "30-40s", speaker: "neel", line: "Returns matter less than expense ratios." },
  ],
  on_screen_text_beats: [{ time: "1s", text: "returns", style: "subtitle" }],
  save_beat: { time: "10s", what: "the framework" },
  settle_line: "Consider this carefully.",
  word_count_estimate: 50,
  carousel_companion: false,
};

const tooShortScript: ScriptOutput = {
  ...passingScript,
  cover_text: "I had a question",
  hook: "I had a question.",
  beats: [{ time: "0-3s", speaker: "ravi", line: "I had ₹4 lakh once." }],
  settle_line: "Hmm.",
  word_count_estimate: 11,
};

const longCoverScript: ScriptOutput = {
  ...passingScript,
  cover_text: "Here is a really really really long cover frame that is way too many words to fit",
};

const cases: TestCase[] = [
  {
    name: "Passing script (calm, anchored, specific number, valid structure)",
    script: passingScript,
    mode: "narrative",
    expect: { passed: true },
  },
  {
    name: "AI-tells script (essentially, fundamentally, demonstrates, etc.)",
    script: aiTellsScript,
    mode: "narrative",
    expect: { passed: false, mustHaveHardFailRule: "hedge-essentially" },
  },
  {
    name: "Self-help close: 'you've got this'",
    script: aiTellsScript,
    mode: "narrative",
    expect: { passed: false, mustHaveHardFailRule: "selfhelp-got-this" },
  },
  {
    name: "CTA script (DM me / link in bio / smash that)",
    script: ctaScript,
    mode: "narrative",
    expect: { passed: false, mustHaveHardFailRule: "cta-dm" },
  },
  {
    name: "No personal anchor + 'many/most people' generic",
    script: noAnchorScript,
    mode: "narrative",
    expect: { passed: false, mustHaveHardFailRule: "open-many-people" },
  },
  {
    name: "Word count below punch range",
    script: tooShortScript,
    mode: "punch",
    expect: { passed: false, mustHaveHardFailRule: "structural-wordcount-punch" },
  },
  {
    name: "Cover text over 7 words",
    script: longCoverScript,
    mode: "narrative",
    expect: { passed: false, mustHaveHardFailRule: "structural-cover-too-long" },
  },
];

let pass = 0;
let fail = 0;

for (const tc of cases) {
  const result = lint(tc.script, { mode: tc.mode });
  const allViolations = [...result.hardFails, ...result.softWarns];
  const matchedHardFailRule = tc.expect.mustHaveHardFailRule
    ? result.hardFails.some((v) => v.rule === tc.expect.mustHaveHardFailRule)
    : true;

  const passed =
    result.passed === tc.expect.passed && matchedHardFailRule;

  if (passed) {
    pass++;
    console.log(`✓ ${tc.name}`);
    if (!tc.expect.passed) {
      const ruleList = [...new Set(result.hardFails.map((v) => v.rule))].slice(0, 4);
      console.log(`    caught: ${ruleList.join(", ")}${result.hardFails.length > 4 ? `, +${result.hardFails.length - 4} more` : ""}`);
    }
  } else {
    fail++;
    console.log(`✗ ${tc.name}`);
    console.log(`    expected passed=${tc.expect.passed}, got passed=${result.passed}`);
    if (tc.expect.mustHaveHardFailRule) {
      console.log(`    expected rule "${tc.expect.mustHaveHardFailRule}" in hard fails`);
      console.log(`    actual hard fail rules: ${result.hardFails.map((v) => v.rule).join(", ")}`);
    }
    console.log(`    all violations: ${allViolations.length}`);
  }
}

console.log(`\n${pass}/${pass + fail} tests passed`);
process.exit(fail === 0 ? 0 : 1);
