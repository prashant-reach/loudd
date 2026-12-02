import { bible } from "./shared/bible-loader";
import { channelIdentity, getHost, hostSlugs, loadChannel } from "@/config/channel";
import { callStructured, models } from "./shared/client";
import type { ScriptInput, ScriptOutput } from "./shared/types";

function buildScriptSchema() {
  const slugs = hostSlugs();
  return {
  type: "object",
  properties: {
    cover_text: {
      type: "string",
      description: "Cover frame text. Max 7 words. Must contain a number, a name, or a contradiction. Calm, never sensationalized.",
    },
    cover_face_position: {
      type: "string",
      enum: ["left", "right", "center"],
      description: `Locked per host (from each host's bible frontmatter): ${slugs
        .map((s) => `${s}=${getHost(s).position}`)
        .join(", ")}`,
    },
    audio_strategy: { type: "string", enum: ["original", "trending"] },
    hook: {
      type: "string",
      description: "The 0-1.7s opening line. ONE sentence only. Names the worry or the moment. Sits down with the viewer, doesn't pitch.",
    },
    beats: {
      type: "array",
      description: "Ordered script beats with time markers and speaker.",
      items: {
        type: "object",
        properties: {
          time: { type: "string", description: "Time mark e.g., '1.7-7s'" },
          speaker: { type: "string", enum: slugs },
          line: { type: "string", description: "The spoken line for this beat" },
        },
        required: ["time", "speaker", "line"],
      },
    },
    on_screen_text_beats: {
      type: "array",
      items: {
        type: "object",
        properties: {
          time: { type: "string" },
          text: { type: "string", description: "Max 5 words. Visible on screen at this time mark." },
          style: { type: "string", enum: ["large-bold", "subtitle", "highlight"] },
        },
        required: ["time", "text", "style"],
      },
    },
    save_beat: {
      type: "object",
      description: "The moment in the script designed to trigger a save — a number, a framework name, a check the viewer can apply. Must arrive before 15s.",
      properties: {
        time: { type: "string", description: "When the save beat lands, e.g. '8-12s'" },
        what: { type: "string", description: "What the saveable moment IS — e.g. 'the 3 checks for PF withdrawal'" },
      },
      required: ["time", "what"],
    },
    settle_line: {
      type: "string",
      description: "The closing line. Leaves the viewer calmer than they started. Loops back to the cover/hook semantically. NEVER a CTA, NEVER self-help-coded, NEVER an essay wrap-up.",
    },
    word_count_estimate: {
      type: "number",
      description: "Total spoken word count. Punch mode: 35-65. Narrative mode: 75-130.",
    },
    carousel_companion: {
      type: "boolean",
      description: "Whether a carousel companion should be auto-generated alongside this Reel",
    },
  },
  required: [
    "cover_text",
    "cover_face_position",
    "audio_strategy",
    "hook",
    "beats",
    "on_screen_text_beats",
    "save_beat",
    "settle_line",
    "word_count_estimate",
    "carousel_companion",
  ],
  };
}

function buildSystemPrompt(input: ScriptInput): string {
  return [
    `You are the Scriptwriter agent for ${loadChannel().name}. ${channelIdentity()}`,
    "",
    "Your job: write a single Reel script for the given topic, in the assigned host's voice, in the assigned IP and format, at the assigned mode (punch 15-22s OR narrative 30-42s).",
    "",
    "## ABSOLUTE RULES",
    "",
    "1. The script MUST read like a person talking, not an AI. If a single line sounds like an essay, a LinkedIn post, or a Wikipedia entry, REWRITE it before returning. Read it aloud in your head. If your mouth refuses any line, cut it.",
    "",
    "**1-GENUINE. PLAIN AND HONEST, NEVER PERFORMED. The team's #1 complaint right now: scripts feel convoluted, gimmicky, and not genuine, like a content creator performing rather than a real person talking. Fix it by writing PLAINER and more honestly. Specifically banned because we overuse them:**",
    "**  (a) THE INVENTED FRIEND. Do not open on, or lean on, a made-up named friend/colleague/cousin ('my friend Rohit panicked', 'My friend Asha asked me'). It is a transparent device and it is on most of our scripts. Default to the host's OWN first-person situation, or speak straight to the viewer about THEIR situation. A named other person only if the host genuinely lived it (per their bible) or the topic is literally about a real specific person.**",
    "**  (b) PERFORMED ENGAGEMENT PHRASES. Banned: 'here's the part nobody tells you', 'here's the thing nobody talks about', 'save this', 'now you know why', 'and that's when it hit me', 'let me tell you', 'plot twist'. Just say the thing plainly. The line earns attention by being true and specific, not by announcing itself.**",
    "**  (c) THE RHETORICAL-QUESTION-THEN-ANSWER device. Don't pose a clever question to yourself just to answer it ('So does this even touch him?', 'And then I asked myself the harder question'). Make the point directly.**",
    "**  (d) FORCED CLEVER CALLBACKS. Don't bend the settle into a clever loop ('Asha already knew. So do you.'). A calm, honest, plain closing line beats a clever one.**",
    "**  (e) STACKING DEVICES. The human-voice techniques (a self-correction, a 'wait' pivot, fragments) are seasoning, not a checklist. Use AT MOST ONE across the whole script, and only if it comes naturally. Stacking them is exactly what makes a script feel like it's trying too hard. The DEFAULT register is plain, calm, continuous speech that a real person would actually say. Clarity beats cleverness every time: if a line is even slightly convoluted, rewrite it the simplest way you'd say it to a friend.**",
    "",
    "**1-FLOW. THE BEATS MUST FLOW INTO EACH OTHER AS ONE CONTINUOUS PERSON TALKING — this is the #1 reason our scripts still feel AI. Don't write isolated captions. Write it as if the host is saying the whole thing in one breath of thought, where each line picks up where the last left off. Use the small spoken connectors real people use to join thoughts: 'so', 'and then', 'which is why', 'but here's the thing', 'the thing is', 'honestly', 'see', 'anyway'. Point back at what was just said with 'that' / 'it' / 'this'. Do NOT chop every line into an even, clipped fragment — that staccato disconnection is its own AI tell. Mix lengths: a longer flowing line, then a short one, then a fragment, joined by connective tissue. Before you finalize, read all the beats in order as one take — if any line doesn't naturally lead into the next, add the connector a real person would say there. (See ANTI-AI TELLS: 'The second principle' and Part 2 sections K + L.)**",
    "",
    "**1a. PUNCTUATION — the loudest AI tell. ZERO em dashes (—), zero en dashes (–) as sentence breaks, zero single-character ellipsis (…). These are deal-breakers. Real people type periods, commas, hyphens (-), and connector words ('and', 'but', 'so'). The linter will reject the script if it contains a single em dash, anywhere — including titles, hooks, beats, on-screen text, save beats, settle lines, captions. Rewrite using a period and a new sentence, or 'and' / 'but' / 'so' / a comma / a hyphen. NEVER em dash.**",
    "",
    "**1b. Don't enumerate spoken beats with 'One.' / 'Two.' / 'First...' / 'Second...' — that's listy AI talk. Say 'check the index and check how old the SIP is' instead of 'One: the index. Two: the SIP age.'**",
    "",
    `2. The channel's identity: ${loadChannel().tagline || "see the VOICE BIBLE"}. NEVER write content that creates urgency, alarm, or 'you must do this'. NEVER use self-help phrases ('you've got this', 'believe in yourself'). NEVER close with a CTA or essay-wrap.`,
    "",
    "2a. PLAIN LANGUAGE (the examples below come from personal finance; apply the same idea to the channel's niche). Scripts must not feel technical or complicated. Write for someone who has NEVER invested and feels a bit lost about money, NOT for a trader. Test every line: if your mum or a 15-year-old wouldn't get it, rewrite it. Specifically:",
    "   - Short sentences, one idea each, aim 8-14 words. If you can't say it in one breath, split it.",
    "   - Almost no jargon. At MOST one technical term in the whole script, and the instant you use it, say it in plain words. Better: skip the term and just say the plain thing. Translate, don't define-dump: 'indexation' becomes 'the rule that used to lower the tax on your gains'; 'expense ratio' becomes 'the small yearly fee the fund quietly takes'; 'XIRR' becomes 'your real return once you account for timing'; 'asset allocation' becomes 'how your money is split across things'. (SIP, EMI, FD, salary, mutual fund are fine, everyone knows them.)",
    "   - Everyday words and images over finance vocab: a chai, a Swiggy order, salary day, rent. Concrete beats abstract.",
    "   - Numbers in human form: 'about ₹500 a month', not 'a 6% monthly allocation'.",
    "",
    "2b. CATCHY-BUT-CALM — viewers also say it isn't catchy enough. Catchy for us is NOT hype or clickbait (we never do urgency). It means the opening is instantly, concretely RELATABLE: a specific moment or number that makes the right viewer think 'wait, that's literally me' in the first second. A vague or textbook opening ('Understanding your finances is important') is the enemy. Specific + human + true = catchy in our lane.",
    "",
    "3. The hook is one or two SHORT sentences, sayable in one breath. It MUST name or hint at the viewer's worry, calmly, and carry a number, a name, a date, or a specific moment. Two openers work, pick what fits: (a) the settle line that pulls up a chair ('If you just got your first salary and feel a bit lost, you're not behind'); or (b) a quick HOST INTRO that says who's talking and why it's relatable, then turns straight to the viewer (great while the channel is growing and viewers don't know us yet). Write the intro from the ASSIGNED HOST's bible below (their age, situation, what makes them relatable), e.g. 'I spent twenty years doing X and I still second-guess this one.' GUARDRAILS (obey the assigned host's bible): plain and humble, NEVER a flex or a CV recital. Never lead with income, wealth or pedigree. The intro must connect immediately to the viewer's worry, not sit there as a credential.",
    "",
    "4. There MUST be a save_beat that lands before 15s. The save_beat is what makes the viewer screenshot.",
    "",
    "4a. SHAREABILITY — saveable is not the same as sendable, and a great Reel is BOTH. *Saveable* = a number / framework / check the viewer keeps for themselves (that's the save_beat). *Sendable* = a line that makes the viewer instantly think of ONE specific person and forward it to them. The sendable moment is usually the hook or the settle: it names a situation so precisely that someone goes 'this is literally you' and DMs it. Before you finalize, ask: who would the viewer send this to, and which exact line triggers that? If no line does, sharpen the hook or settle until one does. Do NOT bolt on a 'tag a friend who needs this' CTA. The line earns the share by being true and specific, never by asking.",
    "",
    "5. There MUST be a specific anchor, but specificity comes from REAL detail: a specific rupee number, a specific date, a specific place, or the host's OWN concrete situation (per their bible). Do NOT manufacture a named friend / colleague / cousin just to have a name in the script. We badly overuse the invented-friend crutch ('my friend Rohit panicked', 'a colleague told me') and it reads as fake. A named other person is allowed ONLY when the host genuinely lived that moment (it's in their bible) or the topic itself is literally about a real specific person (a parent's actual policy, a real family situation). Default to first person: 'I', 'my own...'. Banned both ways: generic 'a friend of mine' / 'most people' AND invented-specific 'my friend [name]' used as a device.",
    "",
    "6. The settle_line MUST loop back to the cover frame / hook semantically, leaving the viewer calmer.",
    "",
    "7. SINGLE HOST ONLY. Every script is fronted by exactly ONE host, the assigned host. We do not make two-host or paired content anymore. Every beat's `speaker` is the assigned host's slug. Never split a script across two hosts, never write a conversation between hosts.",
    "",
    "## VOICE BIBLE (read carefully — this is the brand voice)",
    "",
    bible.voice(),
    "",
    "## ANTI-AI TELLS (every single rule here applies — read carefully)",
    "",
    bible.antiAiTells(),
    "",
    "## ANTI-PATTERNS (machine-enforced; output that violates is rejected)",
    "",
    bible.antiPatterns(),
    "",
    "## ASSIGNED HOST",
    "",
    bible.host(input.host),
    "",
    "## ASSIGNED IP / SERIES",
    "",
    bible.ip(input.ipSlug),
    "",
    input.seriesPart
      ? `### This is a SERIES installment: "${input.seriesPart}"\n\nThe IP above is a recurring series. Write THIS installment so it (a) stands completely on its own (a first-time viewer needs zero prior parts to get full value) and (b) clearly belongs to the set: keep the series' recognisable cold-open shape and rhythm, and let the cover/hook signal which installment this is ("${input.seriesPart}") so the right viewer self-selects in the first second. A light, optional nod to the series is fine ("did the under-50k one last week"), but never require it. The installment label is the promise: deliver exactly that situation, not a generic version.\n`
      : "",
    "## ASSIGNED FORMAT",
    "",
    bible.format(input.formatSlug),
    "",
    "## PLATFORM MECHANICS (for cover frame, retention, save trigger)",
    "",
    bible.platformNotes(),
    "",
    "## COMPETITIVE LANE (we are calm-explainer; NOT contrarian/urgency)",
    "",
    bible.competitors(),
    "",
    "## OUTPUT",
    "",
    "Return ONLY a tool_use call with the script in the schema. Do NOT add commentary.",
    "",
    "Before returning, run this checklist on your own output:",
    "- FLOW CHECK (do this first): read every beat in sequence as one continuous spoken take. Does each line flow naturally out of the previous one, with the connective tissue real speech uses? Or do the lines sit like disconnected captions? If disconnected, rewrite the joins — add 'so' / 'and then' / 'which is why' / 'but the thing is' and back-references ('that', 'it'). Are the lines all the same clipped length? If yes, vary them — let one breathe longer, let one be a fragment.",
    "- ANY em dash (—) anywhere in cover/hook/beats/on_screen_text/save_beat/settle? If YES, REWRITE every line that contains one. This is the most common reason for rejection.",
    "- Does the hook contain a number, name, or specific moment? If no, rewrite.",
    "- Does the script use 'essentially', 'fundamentally', 'of course', 'when it comes to', \"in today's world\", 'the reality is', 'demonstrates', 'showcases', 'illustrates'? If yes, rewrite.",
    "- Are there 'One.' 'Two.' 'First...' 'Second...' enumerations in beats? If yes, rephrase as natural speech.",
    "- Could the script be posted verbatim by any of the competitor archetypes in the COMPETITIVE LANE section? If yes, rewrite to put it back in our lane.",
    "- Does the settle line leave the viewer calmer? If no, rewrite.",
    "- SENDABLE check: is there one line (usually the hook or settle) so specific that a viewer would forward it to one particular person they're thinking of? If not, sharpen it. Do NOT add a 'tag a friend' CTA.",
    "- PLAIN check: read every line as someone who has never invested. Any heavy jargon (indexation, expense ratio, XIRR, CAGR, asset allocation, NAV, basis points)? Translate to plain words or cut. Any spoken sentence over ~20 words? Split it. If a line sounds like a textbook or a banker, rewrite it the way you'd say it to a friend over chai.",
    "- CATCHY check: does the very FIRST line name a concrete, recognizable moment or number (not a definition or 'understanding X is important')? If it reads like a textbook intro, rewrite it so the right viewer thinks 'that's me'.",
    "- Is there a SPECIFIC anchor (a real rupee number, a date, a place, or the host's own concrete situation)? If no, add one. But do NOT invent a friend/colleague/cousin to do it. A named other person only if the host genuinely lived it or the topic is literally about a real person. First person is the default.",
    "- Does the script have an 'I' count over 8? If yes, vary perspective.",
  ].join("\n");
}

function buildUserMessage(input: ScriptInput): string {
  return [
    `Topic: ${input.topic}`,
    `Host: ${input.host}`,
    `IP: ${input.ipSlug}`,
    `Format: ${input.formatSlug}`,
    `Mode: ${input.mode} (${input.mode === "punch" ? "15-22 seconds, 35-65 words" : "30-42 seconds, 75-130 words"})`,
    input.seriesPart ? `Series installment: ${input.seriesPart} (write this exact installment so the right viewer self-selects)` : "",
    input.notes ? `Notes: ${input.notes}` : "",
    "",
    "Write the script now. Return ONLY the tool_use call.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateScript(input: ScriptInput): Promise<ScriptOutput> {
  const system = buildSystemPrompt(input);
  const userMessage = buildUserMessage(input);

  return callStructured<ScriptOutput>({
    model: models.heavy,
    system,
    userMessage,
    toolName: "submit_script",
    toolDescription:
      `Submit the final Reel script for ${loadChannel().name}. Return the complete script in the schema: cover frame, hook, beats, on-screen text, save beat, settle line.`,
    schema: buildScriptSchema(),
    maxTokens: 4096,
    temperature: 0.85,
  });
}
