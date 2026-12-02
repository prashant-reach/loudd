import { NextResponse } from "next/server";

import { lint } from "@/agents/linter";
import type { FullBundle } from "@/agents/shared/types";
import { saveBundle } from "@/lib/persistence/bundles";

export const dynamic = "force-dynamic";

/**
 * Demo endpoint — generates a fake-but-realistic bundle for UI testing without an API key.
 * Useful to validate the /brief/[id] page rendering, the briefs index, and end-to-end UI flow.
 */
export async function POST() {
  const script = {
    cover_text: "Should I worry about my SIP?",
    cover_face_position: "center" as const,
    audio_strategy: "original" as const,
    hook: "A friend asked me last week if his flat SIP returns mean something is broken — let me show you the check I ran with him.",
    beats: [
      {
        time: "0-3s",
        speaker: "neel" as const,
        line: "Anuj has run his ELSS for 18 months. ₹4,200 a month. Returns sitting at 3.2%.",
      },
      {
        time: "3-8s",
        speaker: "neel" as const,
        line: "He thinks something's broken. It might be. Or it might not be.",
      },
      {
        time: "8-15s",
        speaker: "neel" as const,
        line: "The first number I'd look at is not the return. It's what was on the table when he started — Nifty 500 was at 19,200 then, it's at 19,650 today.",
      },
      {
        time: "15-25s",
        speaker: "neel" as const,
        line: "His SIP is doing exactly what the market is doing. The 18 months feels flat because the market has been flat. Nothing is broken — the timeline is just longer than 18 months.",
      },
      {
        time: "25-35s",
        speaker: "neel" as const,
        line: "If you've felt this — open your fund's NAV from 18 months ago. Compare it to the index from 18 months ago. If they tracked together, your SIP is fine.",
      },
    ],
    on_screen_text_beats: [
      { time: "1s", text: "18 months flat", style: "large-bold" as const },
      { time: "10s", text: "Compare to what?", style: "highlight" as const },
      { time: "22s", text: "Nifty 500: +2.3%", style: "highlight" as const },
    ],
    save_beat: { time: "8-15s", what: "the actual check — compare your fund NAV to the index over the same period" },
    settle_line: "So — probably not broken. Just a flat market with a tighter timeline than the math needs.",
    word_count_estimate: 124,
    carousel_companion: true,
  };

  const editorBrief = {
    format: "handwritten-screen-share",
    shot_list: [
      { time: "0-1.7s", shot: "iPad screen with marker stroke + cover text overlay", notes: "Face-cam top-right (15% frame), draw stroke 1: 'SIP — 3.2% over 18m'" },
      { time: "1.7-7s", shot: "Continue handwritten breakdown — Anuj's number", notes: "Write '₹4,200/m', circle '3.2%'" },
      { time: "7-15s", shot: "Hand drawing the comparison frame", notes: "Two columns: 'SIP NAV' vs 'Nifty 500'. Box the second column (this is the save beat)" },
      { time: "15-25s", shot: "Hand fills in the actual numbers", notes: "Write '19,200 → 19,650 = +2.3%'. Slow stroke. Let the viewer read." },
      { time: "25-35s", shot: "Final stroke — viewer's action", notes: "Write 'open your fund's NAV — same 18 months — compare'" },
    ],
    b_roll: [],
    on_screen_text: script.on_screen_text_beats,
    subtitle_style: "Burned-in, bottom 15%, white-on-black with thin yellow outline, max 5 words per beat",
    music_vibe: "Very light instrumental pad, no beats. Volume low — voice carries.",
    cuts: "No hard cuts. Single continuous take with the iPad strokes setting the rhythm. ~1 stroke per 2 seconds.",
    references: [
      "Zerodha Varsity Insta — handwritten format reference",
      "Neel's framework strokes from the previous Open Books episode",
    ],
    redactions: [
      "Real Nifty number — confirm against current data before publishing (mock values above)",
    ],
  };

  const caption = {
    variants: [
      {
        angle: "extends with a number",
        text: "Anuj's SIP returns: 3.2% over 18 months. The Nifty 500 over the same 18 months: +2.3%. His SIP is doing what the market is doing.\n\nThe 18-month flat feeling is real. The 18-month timeline is also too short for the math.\n\nNothing's broken. Open your own NAV — compare it to the index over the same window. If they tracked, you're fine.",
      },
      {
        angle: "asks a real question",
        text: "How long do you wait before deciding your SIP is broken?\n\nMost people: 12-18 months.\nThe math: longer than that, especially in a flat market.\n\nThe check that actually tells you: compare your fund NAV move to the index over the same window. If they match — nothing's wrong.",
      },
      {
        angle: "normalizes the worry",
        text: "If you've stared at your SIP returns this month and felt a quiet panic — Anuj had the same panic last week.\n\nWe ran one check together. His fund moved with the market. The market was flat. His SIP was doing exactly what it was supposed to.\n\nThe check takes 2 minutes. Open your fund NAV, open the Nifty 500 chart, compare 18 months ago to today.",
      },
    ],
    hashtags: ["#personalfinance", "#sipinvesting", "#mutualfunds", "#financeindia", "#shouldiworry"],
    disclaimer: "Not financial advice. This is one way to think about it; your situation may differ.",
  };

  const linter = lint(script, { mode: "narrative" });

  const bundle: FullBundle = {
    input: {
      topic: "Should I worry that my SIP returns have been flat for 18 months?",
      host: "neel",
      ipSlug: "should-i-worry-about-this",
      formatSlug: "handwritten-screen-share",
      mode: "narrative",
    },
    script,
    linter,
    critics: [
      {
        critic: "insta-expert",
        verdict: "ship",
        body: `## Verdict\nShip.\n\n## What's working\nThe cover frame phrases the worry calmly without sensationalism — that's exactly how this niche should look at 0s. The save beat at 8-15s with a concrete compare-to-what number is the screenshot moment.\n\n## Hook physics\nFirst sentence carries a named person (Anuj), a number (₹4,200), and a specific timeframe (18 months). That clears the 1.7s thumbstop comfortably.\n\n## Retention check\n7s drop risk is low — the "it might be. Or it might not be" sentence is exactly the re-hook the algorithm rewards.\n\n## Algorithmic risk\nNone flagged. No banned phrases. Save beat lands at 12s, well before the 15s save window closes.\n\n## Niche differentiation\nThe "compare to what?" frame is differentiated. Most creators in this niche would have closed with "stay disciplined." This closes with a specific check the viewer runs themselves.\n\n## Specific rewrites\nNone needed.\n\n## What's missing\nA quick on-screen text overlay at 18s showing the side-by-side bar chart would lift saves further. Nice-to-have, not blocker.`,
      },
      {
        critic: "anxious-viewer",
        verdict: "ship",
        body: `## Gut verdict\nI'd save this. The "Or it might not be" line landed — that's exactly the uncertainty I was feeling, named.\n\n## Did I feel seen?\nYes. The "Anuj had this same panic last week" framing is the kind of leveling that makes me not feel alone in the worry.\n\n## What was the host actually assuming about me?\nDefault-fine. Neel didn't assume I was doing something wrong — he assumed I was confused. That's correct and rare.\n\n## The line that landed\n"The 18 months feels flat because the market has been flat." — That sentence unfucked my head.\n\n## The line that felt off\nNone really. The script doesn't have a CTA, doesn't tell me what to do, doesn't moralize.\n\n## The closing check\nSettled. "Open your own NAV — compare it to the index over the same window" is a small specific action, not homework.\n\n## Out-of-lane risk\nLow. This couldn't come from the urgent contrarian (no urgency, no STOP), or the prescriptive explainer (no prescription). It's in our lane.\n\n## What's missing\nNothing critical. The script does what the IP says it should do.\n\n## Verdict\nShip.`,
      },
    ],
    editorBrief,
    caption,
    ready_for_human_review: linter.passed,
  };

  const id = await saveBundle(bundle.input, bundle);
  return NextResponse.json({ id, bundle, demo: true });
}
