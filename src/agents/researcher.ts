import { channelIdentity, hostSlugs, loadChannel, loadHosts } from "@/config/channel";
import { bible } from "./shared/bible-loader";
import { callStructured, models } from "./shared/client";
import type { HostSlug, Mode } from "./shared/types";
import { balancedUnconsumedSignals, markSignalsConsumed, type ResearchSignal } from "@/lib/persistence/research-signals";
import { listTopicTitles, recentTitlesByStatus } from "@/lib/persistence/topics";
import { finishCronRun, startCronRun } from "@/lib/persistence/cron-runs";

export interface SourceCitation {
  /** Where it came from: 'reddit-r/IndiaInvestments' | 'et-top' | 'google-trends-related' | 'youtube-finance-trending' etc. */
  source: string;
  /** Title of the original signal */
  title: string;
  /** Original URL */
  url?: string;
  /** Engagement signal — upvotes / views / search volume / etc. */
  engagementNote?: string;
}

export type ContentType = "news" | "evergreen" | "series" | "seasonal" | "cultural";

export interface TopicCandidate {
  title: string;
  summary: string;
  viewerWorry: string;
  suggestedHost: HostSlug;
  suggestedIp: string;
  suggestedFormat: string;
  suggestedMode: Mode;
  /** Which lane this belongs to — drives the deliberate inbox mix (not all news). */
  contentType: ContentType;
  /** Series slug when contentType === "series" (e.g. "money-if"). Omitted otherwise. */
  seriesKey?: string;
  /** Installment label when part of a series (e.g. "Salary < ₹50k", "Part 1 of 3"). */
  seriesPart?: string;
  score: number;
  scoreReason: string;
  /** Which scraped signals inspired this candidate. */
  sources: SourceCitation[];
  /** What's working — why this topic earns a spot (timeliness for news; durability + shareability otherwise). */
  whatWorks: string;
  /** The curator's verdict — attached to topics that survive the curation pass. */
  curator?: CuratorVerdict;
}

export interface CuratorVerdict {
  novelty: number;
  insight: number;
  workability: number;
  valueAdd: number;
  impact: number;
  reason: string;
}

export interface ResearcherInput {
  context?: string;
  count?: number;
  hostBias?: HostSlug;
  includeCompetitorBreakouts?: boolean;
  /** Exclude these signal IDs (already-consumed). */
  excludeSignalIds?: string[];
}

function buildSchema(ips: string[], formats: string[]) {
  return {
    type: "object",
    properties: {
      candidates: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description:
                "ONE plain question in the viewer's natural voice, the way they'd actually type it. One thought, first person. HARD RULES: no em dash or en dash anywhere (auto-rejected); no 'setup, twist?' two-parter; do not invent a friend/colleague/cousin to carry the worry. Good: 'Should I worry my SIP returns have been flat for 18 months?', 'Why did my PF balance grow slower this year?'. Bad: 'SIP returns explained', '5 things about PF', 'My friend quit his job, am I behind?'.",
            },
            summary: {
              type: "string",
              description:
                "2-3 sentences on what the post would actually cover. Plain language. Specific. NOT marketing copy.",
            },
            viewerWorry: {
              type: "string",
              description: "The worry the viewer actually has, in 1 sentence, in their own words.",
            },
            suggestedHost: {
              type: "string",
              enum: hostSlugs(),
              description:
                "The host who has actually LIVED this topic — reason from the HOST BIBLES in the system prompt (their lived facts + 'what only X can do' / 'should NOT host' sections), not from age or guesswork. Never assign a life-stage topic (marriage, kids, home-buying, first car, retirement, 20-year arc) to a host who hasn't lived it.",
            },
            suggestedIp: {
              type: "string",
              enum: ips,
              description: "Exact IP slug from the catalogue (case-sensitive).",
            },
            suggestedFormat: {
              type: "string",
              enum: formats,
              description: "Exact format slug from the catalogue (case-sensitive).",
            },
            suggestedMode: { type: "string", enum: ["punch", "narrative"] },
            contentType: {
              type: "string",
              enum: ["news", "evergreen", "series", "seasonal", "cultural"],
              description:
                "Which lane this candidate fills. news = tied to a live signal/headline. evergreen = a worry asked year-round, no signal needed. series = an installment of a recurring franchise (set seriesKey + seriesPart). seasonal = tied to a calendar moment (tax/FY-end, Diwali, appraisal season). cultural = Indian money culture / family / comparison. The batch MUST hit the quota mix below.",
            },
            seriesKey: {
              type: "string",
              description:
                "ONLY when contentType === 'series'. The series IP slug it belongs to (must be one of the IP slugs in the enum that is a series, e.g. 'money-if', 'portfolio-review-90s'). Omit for non-series.",
            },
            seriesPart: {
              type: "string",
              description:
                "ONLY when contentType === 'series'. The installment label a viewer would recognise — e.g. 'Salary < ₹50k', 'Just got married', 'Part 2 of 3'. Omit for non-series.",
            },
            score: { type: "number", minimum: 0, maximum: 1, description: "0-1 fit score." },
            scoreReason: {
              type: "string",
              description:
                "Specific reason — cite the signal IDs/titles you used (e.g. 'r/IndiaInvestments thread with 240 upvotes + ET headline'), not abstract praise.",
            },
            sources: {
              type: "array",
              description:
                "1-4 specific scraped signals that inspired this candidate. Use the source + title verbatim from the scraped signals list. If none of the scraped signals inspired this (evergreen topic), return an empty array — DO NOT invent sources.",
              items: {
                type: "object",
                properties: {
                  source: { type: "string", description: "Source identifier as listed in the signals — e.g. 'reddit-r/IndiaInvestments' or 'et-top'." },
                  title: { type: "string", description: "The signal's title verbatim." },
                  url: { type: "string", description: "The signal's URL if present." },
                  engagementNote: {
                    type: "string",
                    description: "Why this signal is interesting — '240 upvotes / 18 comments', 'trending on Google Trends', '4 ET articles in 24h', etc.",
                  },
                },
                required: ["source", "title"],
              },
            },
            whatWorks: {
              type: "string",
              description:
                "1-2 sentences on why this candidate earns a spot. The justification DEPENDS ON THE LANE:\n• news → cite a hard number from the signals: '240 upvotes on r/IndiaInvestments (above sub median 45)', '4 ET articles in 24h', 'YouTube video 180k views'. A number is only evidence if it is BIG for its platform (YouTube tens-of-thousands+; Reddit vs the ~30-60 sub median). If a signal is flagged 'LOW'/'weak', do NOT cite it as news — reclassify the candidate as evergreen.\n• evergreen → name the durable demand: 'asked every week on r/IndiaInvestments since the sub launched', 'the question every 24yo has after their first salary'. No live number needed.\n• series → why this installment belongs in the set and who it speaks to: 'completes the salary ladder; the < ₹50k cut is the most-searched and least-served'.\n• seasonal → the calendar reason: 'FY ends in March; this is the calm version of the tax panic'.\n• cultural → the recognisable Indian-family moment it names.\nEVERY lane must also pass the shareability test in one clause: who would the viewer SEND this to, and why ('the kind of thing you forward to a friend who just got laid off'). NEVER use vague filler like 'this is trending' or 'people are asking about this' with no number and no named person.",
            },
          },
          required: [
            "title",
            "summary",
            "viewerWorry",
            "suggestedHost",
            "suggestedIp",
            "suggestedFormat",
            "suggestedMode",
            "contentType",
            "score",
            "scoreReason",
            "sources",
            "whatWorks",
          ],
        },
      },
    },
    required: ["candidates"],
  };
}

const ANTI_AI_VOICE_DIRECTIVE = `## VOICE — titles must sound like a real worried person, not a content machine

Every \`title\` and \`summary\` is shown to a human as-is, and our audience can smell AI instantly. THREE tics are wrecking the inbox right now. They are hard-banned.

1. THE EM DASH. Em dashes (the long — ) and en dashes ( the – ) are the single loudest AI tell there is. NEVER put one in a title or a summary. Not once. Use a period, a comma, or just "and" / "but". A title containing one is auto-rejected.

2. THE "SETUP, TWIST?" FORMULA. We have been bolting two clauses together on nearly every title: "[a fact or a situation], [but does it actually matter / am I okay / what now]?" It felt clever once. It is now on most of our titles and reads as a manufactured gimmick. Stop. MOST titles should be ONE plain question, the way the viewer would actually type it into Google or text a friend at midnight.

Good (one plain thought, the viewer's own voice):
- "Should I worry my SIP returns have been flat for 18 months?"
- "Why did my PF balance grow slower this year?"
- "I got my first salary. What do I actually do with it?"
- "Is it too late to start investing at 29?"

Bad (gimmicky, manufactured, or em-dashed):
- "When your SIP feels broken, what to actually check" (engineered-clever framing)
- "RBI is burning dollars to defend the rupee, does any of that reach my savings?" (a headline with a worry stapled on)
- "My friend just quit his job, am I playing it too safe?" (invented friend + two-parter)

3. DON'T MANUFACTURE A FRIEND / COLLEAGUE / COUSIN / PARENT. The worry should usually be the viewer's OWN, in first person ("I", "my"). Routing it through an invented third party ("my friend who...", "my colleague...", "a cousin who...") is a crutch we badly overuse, and it reads as fake. Use a real relationship ONLY when that relationship genuinely IS the subject (a parent's actual policy, a real family money fight). Otherwise keep it first person and direct.

Also banned in titles AND summaries:
- "Essentially", "fundamentally", "of course", "it's worth noting", "importantly", "notably"
- "When it comes to...", "In today's economy/world/market", "The reality is", "The truth is"
- "Demonstrates", "showcases", "highlights", "illustrates"
- "Many/most/some/a lot of people"
- Listicles ("5 things you must know"), outcome promises ("learn how to make ₹1cr"), "Discover/unlock/master"

Test every title by reading it aloud AS the worried viewer typing it. If it sounds like a content strategist engineered it to be clever, rewrite it plainer and more honest.`;

/**
 * Render a signal's engagement with its REAL unit and a weakness flag.
 *
 * "engagement" is apples-to-oranges across sources: 133 Reddit upvotes is a
 * decent thread, but 133 YouTube views is a dead video. The old code printed a
 * bare "engagement: 133" for both, so the model cited a 133-view video as a
 * "strong signal". Here we label the unit and explicitly tell the model when a
 * number is too low to count as demand — so it stops dressing up noise.
 */
function formatEngagement(s: ResearchSignal): string {
  const rp = s.rawPayload && typeof s.rawPayload === "object" ? (s.rawPayload as Record<string, unknown>) : undefined;
  if (!rp) return "";

  // YouTube finance trending → raw view count.
  if (s.source === "youtube-finance-trending" && typeof rp.viewCount === "number") {
    const v = rp.viewCount;
    const tag = v < 20000 ? " — LOW views, weak demand signal, do NOT cite as 'what works'" : "";
    return ` · ${v.toLocaleString("en-IN")} views${tag}`;
  }

  // YouTube comments → likes on the comment. Likes mean "other viewers feel this too" —
  // a genuinely echoed worry, exactly what we want for evergreen/accessible candidates.
  if (s.source === "youtube-comments" && typeof rp.likeCount === "number") {
    const likes = rp.likeCount;
    const replies = typeof rp.replyCount === "number" && rp.replyCount > 0 ? `, ${rp.replyCount} replies` : "";
    const tag = likes >= 20 ? " — many viewers echoed this worry" : "";
    return ` · ${likes} likes${replies}${tag}`;
  }

  // X / Twitter → likes/retweets on a finance tweet; high engagement = a take
  // resonating right now.
  if (s.source.startsWith("x-")) {
    const likes = typeof rp.likes === "number" ? rp.likes : 0;
    const rts = typeof rp.retweets === "number" && rp.retweets ? `, ${rp.retweets} RTs` : "";
    const tag = likes >= 500 ? " — resonating on X right now" : "";
    return ` · ${likes.toLocaleString("en-IN")} likes${rts}${tag}`;
  }

  // Instagram → likes/comments on a competitor's post; a BREAKOUT (above that
  // creator's median) is proof a topic/format is working right now.
  if (s.source.startsWith("instagram-")) {
    const likes = typeof rp.likes === "number" ? rp.likes : 0;
    const comments = typeof rp.comments === "number" ? `, ${rp.comments} comments` : "";
    const views = typeof rp.views === "number" && rp.views ? `, ${rp.views.toLocaleString("en-IN")} views` : "";
    const breakout = rp.isBreakout ? " — BREAKOUT (above this creator's median), a topic/format that's working" : "";
    return ` · ${likes.toLocaleString("en-IN")} likes${comments}${views}${breakout}`;
  }

  // Reddit → upvotes (+ comments). A highly-upvoted thread = a worry that resonates.
  if (s.source.startsWith("reddit-") && typeof rp.score === "number") {
    const up = rp.score;
    const comments = typeof rp.numComments === "number" ? `, ${rp.numComments} comments` : "";
    const tag = up < 50 ? " — modest, near sub median" : up >= 200 ? " — strongly upvoted, this worry resonates" : "";
    return ` · ${up} upvotes${comments}${tag}`;
  }

  return "";
}

/**
 * Bucket the scraped signals into the lenses the team actually thinks in:
 * what's in the NEWS, what's WORKING (demand + views), and the REAL WORRIES
 * viewers voice in their own words. A flat list made every signal look the same;
 * grouped, the model can reason about each for what it's good for — and, crucially,
 * about where WE can be value-additive instead of just echoing the noise.
 */
function buildIntelligenceBrief(signals: ResearchSignal[]): string {
  if (signals.length === 0) return "";
  const news: ResearchSignal[] = [];
  const working: ResearchSignal[] = [];
  const worries: ResearchSignal[] = [];
  for (const s of signals) {
    // Reddit posts from Indian finance subs are real money questions in people's own
    // words (plus an upvote signal for what resonates) — same lane as YT comments.
    if (s.source === "youtube-comments" || s.source.startsWith("reddit-")) worries.push(s);
    else if (
      s.source === "youtube-finance-trending" ||
      s.source.startsWith("google-trends") ||
      s.source.startsWith("instagram-") ||
      s.source.startsWith("x-")
    )
      working.push(s);
    else news.push(s);
  }
  const line = (s: ResearchSignal) => {
    const dateStr = s.publishedAt ? s.publishedAt.toISOString().slice(0, 10) : "";
    const engStr = formatEngagement(s);
    return `- [${s.source}${dateStr ? ` · ${dateStr}` : ""}${engStr}] ${s.title}${s.sourceUrl ? ` (${s.sourceUrl})` : ""}${s.summary ? `\n  ${s.summary.slice(0, 220)}` : ""}`;
  };
  const section = (heading: string, how: string, items: ResearchSignal[], cap: number) =>
    items.length ? `\n### ${heading}\n_${how}_\n\n${items.slice(0, cap).map(line).join("\n")}\n` : "";

  return [
    "\n## SIGNAL INTELLIGENCE BRIEF — read the room before you propose",
    "",
    "The scraped signals are grouped by what each is good for. For everything here, ask the VALUE-ADD question: the news and the big creators are already covering the loud version — where can WE add the calm, India-deep, 'here's what it actually means for you' angle that the noise is NOT giving? We win by being additive, not louder.",
    section(
      "📰 IN THE NEWS — fresh headlines",
      "Timely fuel for the NEWS lane. If you build a news topic, cite a real BIG one — and reframe it into our calm lane, never breaking-news urgency or fear.",
      news,
      18,
    ),
    section(
      "📈 WHAT'S WORKING — what India is searching & watching right now",
      "Rising search demand (Google Trends), videos pulling real views (YouTube), and competitor Instagram posts that BREAKOUT above their creator's median (proof a topic/format is landing right now). This is proven appetite. Do NOT copy their framing or hot take — take OUR calm angle on the same demand. Single best place to be value-additive.",
      working,
      18,
    ),
    section(
      "💬 REAL VIEWER WORRIES — YouTube comments + Reddit threads, in their own words",
      "The richest source for the evergreen / accessible / cultural lanes: real money questions people actually ask (and on Reddit, an upvote count showing which worries resonate). Quote the real worry. Ignore praise / logistics / spam.",
      worries,
      20,
    ),
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Map the sources a candidate cited back to the IDs of the scraped signals it actually used,
 * so only those get marked consumed. Matches on URL first (most reliable), then on
 * source + normalized title. Unmatched citations (model paraphrased the title) are simply
 * left unconsumed — they resurface next run, which is safer than burning the whole pool.
 */
function matchCitedSignalIds(candidates: TopicCandidate[], available: ResearchSignal[]): string[] {
  if (available.length === 0) return [];
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const byUrl = new Map<string, string>();
  const bySourceTitle = new Map<string, string>();
  for (const sig of available) {
    if (sig.sourceUrl) byUrl.set(sig.sourceUrl, sig.id);
    bySourceTitle.set(`${sig.source}::${norm(sig.title)}`, sig.id);
  }
  const ids = new Set<string>();
  for (const c of candidates) {
    for (const src of c.sources ?? []) {
      const viaUrl = src.url ? byUrl.get(src.url) : undefined;
      if (viaUrl) {
        ids.add(viaUrl);
        continue;
      }
      const viaSourceTitle = bySourceTitle.get(`${src.source}::${norm(src.title)}`);
      if (viaSourceTitle) ids.add(viaSourceTitle);
    }
  }
  return [...ids];
}

// --- Near-duplicate detection (catches paraphrases, not just exact titles) ---
const DEDUP_STOPWORDS = new Set(
  "the a an and or but if to of in on for with at as it is are was be do does did my me you your i im this that what how should could would can when where why about have has had just get got no not dont know idea even really so out up now then there their they them we our".split(/\s+/),
);
function contentWordSet(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !DEDUP_STOPWORDS.has(w)),
  );
}
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter);
}

// --- Theme saturation: stop the model returning to the SAME subject every run ---
// The lexical near-dup filter only catches reworded titles, not "five different
// gratuity angles". So we also count how often each SUBJECT word already appears
// across existing titles and (a) tell the model which subjects are saturated, and
// (b) drop any new candidate built on one. Generic/structural words below are
// excluded so we ban "gratuity"/"nps"/"diwali", not "salary"/"money"/"feel".
const GENERIC_THEME_WORDS = new Set(
  "money salary salaried job jobs work working worker earn earns earning earned income paid pay year years month months week weeks day days first second new old still already actually really genuinely honestly thing things stuff people person friend friends colleague parent parents partner spouse family sibling worry worried worrying scared anxious afraid confused lost okay fine understand understanding question questions answer help start started starting begin able idea ideas figure feel feels feeling thought think someday somehow maybe matter much many little bit lot kind sort guess wonder mean means doing keep going part bonus number numbers paper amount actual"
    .split(/\s+/),
);
function themeWordsOf(set: Set<string>): string[] {
  // contentWordSet already strips short words + common stopwords; we drop the
  // generic finance/structural recurrers so only real subjects remain.
  return [...set].filter((w) => !GENERIC_THEME_WORDS.has(w));
}
function saturatedThemes(titles: string[], minCount = 3, top = 25): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const t of titles) {
    for (const w of themeWordsOf(contentWordSet(t))) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= minCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top);
}

/**
 * A distilled COVERAGE MAP of what the inbox already covers — built by grouping
 * existing titles under their primary subject (the most-recurring theme word in
 * the title), sorted by how heavily covered each subject is. This replaces the
 * 250-raw-title dump: instead of asking the model to scan a flat wall of titles,
 * we hand it the territory already taken so it can reason about the WHITE SPACE.
 * Deterministic — no LLM call, always fresh, no cache to go stale.
 */
function buildCoverageMap(titles: string[]): string {
  if (titles.length === 0) return "";
  // Global frequency of each subject word, so each title can be filed under its
  // single most-central subject (the one shared with the most other titles).
  const freq = new Map<string, number>();
  for (const t of titles) for (const w of themeWordsOf(contentWordSet(t))) freq.set(w, (freq.get(w) ?? 0) + 1);

  const groups = new Map<string, string[]>();
  const misc: string[] = [];
  for (const t of titles) {
    const themes = themeWordsOf(contentWordSet(t));
    if (themes.length === 0) {
      misc.push(t);
      continue;
    }
    // Primary subject = the theme word in this title that's most common overall.
    const primary = themes.reduce((a, b) => ((freq.get(b) ?? 0) > (freq.get(a) ?? 0) ? b : a));
    const arr = groups.get(primary) ?? [];
    arr.push(t);
    groups.set(primary, arr);
  }

  const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const covered = ordered
    .map(([subject, ts]) => {
      const example = ts[0].length > 90 ? ts[0].slice(0, 88) + "…" : ts[0];
      return ts.length > 1
        ? `- **${subject}** ×${ts.length} — e.g. "${example}"`
        : `- ${subject} — "${example}"`;
    })
    .join("\n");

  return `\n## COVERAGE MAP — the territory the inbox ALREADY covers (propose into the WHITE SPACE)\n\nEach line is a subject already in the system and how many topics sit on it. Heavily-covered subjects (×N) are crowded — the channel does NOT need more there. Your job is to find what's MISSING from this map: subjects, life-stages, and money moments not represented below. If your idea fits an existing line, it is not new enough.\n\n${covered}${misc.length ? `\n- (+${misc.length} miscellaneous)` : ""}\n`;
}

/**
 * Taste calibration from the team's REAL approve/reject decisions. The abstract
 * rules describe the ideal topic; this shows what the team actually greenlights
 * vs kills, which is a stronger fit signal. Fed to both the generator (make more
 * like the approved) and the curator (score with the team's taste in mind).
 */
function buildCalibrationBlock(approved: string[], rejected: string[]): string {
  if (approved.length === 0 && rejected.length === 0) return "";
  const sec = (heading: string, how: string, items: string[]) =>
    items.length ? `\n### ${heading}\n_${how}_\n\n${items.map((t) => `- ${t}`).join("\n")}\n` : "";
  return [
    "\n## TASTE CALIBRATION — what the team actually greenlights (strongest fit signal)",
    "",
    "These are real decisions the team made on past topics. Trust them over the abstract rules above. Make more in the spirit of the APPROVED set; steer clear of whatever the REJECTED set has in common (too generic, wrong host, off-voice, already-covered).",
    sec("✅ APPROVED — the team said YES", "Match this energy — subject choice, specificity, voice, lane.", approved),
    sec("❌ REJECTED — the team said NO", "Do not propose topics that share what these have in common.", rejected),
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Deterministic safety net for the #1 banned AI tell: strip em/en dashes from
 * displayed text. The prompt tells the model not to use them, but ~88% of titles
 * historically still did, so we guarantee it here. A dash followed by a capital
 * becomes a sentence break; otherwise a comma (which reads fine in a question).
 */
function deEmDash(s: string | undefined): string {
  if (!s) return s ?? "";
  return s
    .replace(/\s*[—–]\s*(?=[A-Z])/g, ". ")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*\?/g, "?")
    .trim();
}

// Fisher-Yates shuffle so the scraped-signal sample (and thus the news lane)
// varies run to run instead of always anchoring on the same hottest item.
function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- LLM curator: semantic dedup + novelty/insight/workability scoring ---------
const CURATOR_SCHEMA = {
  type: "object",
  properties: {
    decisions: {
      type: "array",
      description: "Exactly one decision per candidate, addressed by its index.",
      items: {
        type: "object",
        properties: {
          index: { type: "number", description: "0-based index of the candidate in the list provided." },
          isDuplicate: {
            type: "boolean",
            description:
              "True if this candidate covers the SAME underlying subject/worry as an existing topic, OR as an earlier (lower-index) candidate in this same list — even when the wording is completely different. Judge by the subject the viewer is actually asking about, not by shared words. 'What is gratuity' and 'is gratuity part of my CTC' are the SAME subject → duplicate.",
          },
          duplicateOf: {
            type: "string",
            description: "If isDuplicate, the title (existing topic, or earlier candidate) it overlaps with. Empty string otherwise.",
          },
          novelty: { type: "number", minimum: 1, maximum: 5, description: "5 = a subject/angle the inbox has never touched. 1 = well-trodden ground for this channel." },
          insight: {
            type: "number",
            minimum: 1,
            maximum: 5,
            description:
              "5 = carries a genuine reframe or non-obvious second-order question the viewer hasn't considered. 1 = a generic 'what is X' explainer with no surprise. Score the ANGLE, not the subject.",
          },
          workability: {
            type: "number",
            minimum: 1,
            maximum: 5,
            description:
              "5 = a host can shoot a specific, credible 30s piece today with a real number/scenario on screen. 1 = vague/generic, nothing concrete to show. Also dock if no host has genuinely LIVED it.",
          },
          valueAdd: {
            type: "number",
            minimum: 1,
            maximum: 5,
            description:
              "5 = our calm, India-deep, 'what this means for you' treatment adds something a viewer can't get from the news article or a big creator's hot take. 1 = we'd just be repeating what's already loud out there. Reward topics that take proven demand and give it OUR additive angle.",
          },
          impact: {
            type: "number",
            minimum: 1,
            maximum: 5,
            description:
              "5 = lands on a real worry the viewer genuinely carries and would feel SEEN by (the 'am I doing okay?' register: first salary, am I behind, is my money okay, a family money knot). 1 = a low-stakes markets factlet the viewer doesn't actually lose sleep over (an IPO, an index-level move, 'should I care about X company'). Be harsh here: most generic news scores 2. This is how we stop the inbox filling with same-y, low-stakes news.",
          },
          reason: { type: "string", description: "One sentence: the deciding factor for this verdict." },
          sharperTitle: {
            type: "string",
            description:
              "Optional. A sharper title in the viewer's own voice if you can clearly improve it (same subject, better hook). Omit if the original is already strong. Never change the subject.",
          },
        },
        required: ["index", "isDuplicate", "novelty", "insight", "workability", "valueAdd", "impact", "reason"],
      },
    },
  },
  required: ["decisions"],
};

interface CuratorDecision {
  index: number;
  isDuplicate: boolean;
  duplicateOf?: string;
  novelty: number;
  insight: number;
  workability: number;
  valueAdd: number;
  impact: number;
  reason: string;
  sharperTitle?: string;
}

/**
 * Second reasoning pass. Reads the candidates against everything already in the
 * system and keeps only the best `count` that are genuinely NEW (semantically,
 * not just lexically), insightful, and workable. This is the real anti-duplication
 * gate — the lexical filters before it are just a cheap pre-pass.
 */
export async function curateTopics(
  candidates: TopicCandidate[],
  existingTitles: string[],
  count: number,
  calibration = "",
): Promise<{ kept: TopicCandidate[]; decisions: CuratorDecision[] }> {
  if (candidates.length <= 1) return { kept: candidates.slice(0, count), decisions: [] };

  const system = [
    `You are the Curator for ${loadChannel().name}${loadChannel().handle ? ` (${loadChannel().handle})` : ""}, the editor who decides which proposed topics actually make it into the inbox.`,
    "",
    "You are the channel's defense against the failure modes the team keeps hitting:",
    "1. THE SAME TOPIC AGAIN — a worry we have already covered, re-proposed in different words. You catch these by SUBJECT, not by wording. If we've done gratuity, every gratuity angle is a duplicate, full stop.",
    "2. THE BLAND EXPLAINER — a topic that's technically new but says nothing a viewer couldn't guess from the title.",
    "3. THE GIMMICK — and this is the one hurting us most right now. Titles that read as engineered-clever instead of genuine. Specifically: (a) em or en dashes (the loudest AI tell, NEVER allowed in a title), (b) the 'setup, twist?' two-parter formula ('[a fact], does it actually matter?'), and (c) a manufactured friend / colleague / cousin / parent carrying a worry that should just be the viewer's own in first person. These feel fake. Penalise them hard.",
    "",
    "For every candidate, decide: is it a duplicate (vs existing topics OR an earlier candidate in the list)? Then score novelty, insight, workability, value-add, AND impact honestly — be a hard marker; most 'fine' topics are a 3, reserve 5s. IMPACT is the one we're failing on: score LOW (1-2) the low-stakes markets factlets (an IPO, an index move, 'should I care about X company') that don't touch how a real viewer feels about their own money, and score HIGH (4-5) the worries a viewer genuinely carries ('am I behind', 'is my money okay', first salary, a family money knot). CRUCIAL: when a kept topic's title is gimmicky (em dash, two-parter, or invented person), you MUST rewrite it via sharperTitle into ONE plain first-person question in the viewer's real voice, same subject, no em dash, no invented person. Also avoid stacking the same device (don't pass five 'my parents...' titles).",
    "",
    "We will keep the best non-duplicate candidates. A smaller set of sharp, genuine, distinct topics beats a full set padded with repeats or gimmicks. Do not inflate scores to fill the batch.",
  ].join("\n");

  const existing = existingTitles.length
    ? existingTitles.map((t) => `- ${t}`).join("\n")
    : "(nothing yet)";
  const list = candidates
    .map(
      (c, i) =>
        `[${i}] (${c.contentType}) ${c.title}\n    worry: ${c.viewerWorry}\n    covers: ${c.summary}`,
    )
    .join("\n\n");

  const userMessage = [
    calibration,
    `\n## Already in the system (${existingTitles.length} topics) — anything covering one of these subjects is a DUPLICATE\n`,
    existing,
    `\n## New candidates to judge (${candidates.length}) — return one decision per index\n`,
    list,
    `\nReturn a decision for EVERY index. Mark duplicates. Score the rest (weigh value-add and the team's taste calibration heavily). We will keep the ${count} best distinct, insightful, workable topics, so be discerning.`,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await callStructured<{ decisions: CuratorDecision[] }>({
    model: models.heavy,
    system,
    userMessage,
    toolName: "submit_curation",
    toolDescription: "Submit one keep/drop + scoring decision per candidate index.",
    schema: CURATOR_SCHEMA,
    maxTokens: 4096,
  });

  const byIndex = new Map(result.decisions.map((d) => [d.index, d]));
  // Full ranked pool of non-duplicates (NOT sliced to count). The caller does the
  // final host-balanced + news-capped selection over this ranked list, so it can
  // trade a little score for host diversity — which a plain top-N slice can't.
  const ranked = candidates
    .map((c, i) => ({ c, d: byIndex.get(i) }))
    // No decision = the curator didn't object; keep it but score it neutrally.
    .filter((x) => !x.d || !x.d.isDuplicate)
    .map((x) => {
      const d = x.d;
      const title = d?.sharperTitle?.trim() ? d.sharperTitle.trim() : x.c.title;
      // impact weighted 2x — "this doesn't feel impactful" is the current complaint.
      const score = d ? d.novelty + d.insight + d.workability + d.valueAdd + 2 * d.impact : 10; // neutral fallback
      const curator: CuratorVerdict | undefined = d
        ? { novelty: d.novelty, insight: d.insight, workability: d.workability, valueAdd: d.valueAdd, impact: d.impact, reason: d.reason }
        : undefined;
      return { topic: { ...x.c, title, ...(curator ? { curator } : {}) }, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.topic);

  // Safety net: if the curator was so harsh nothing survived, fall back to the
  // pre-filtered candidates rather than returning an empty inbox.
  return { kept: ranked.length > 0 ? ranked : candidates.slice(0), decisions: result.decisions };
}

/**
 * Final selection from the curator's ranked pool that enforces DIVERSITY the score
 * alone won't: a cap per host (so one batch isn't all one host) and a hard cap on
 * news (so the inbox isn't a low-stakes markets feed). Falls back to relaxing the
 * caps only as far as needed to still return `count` topics.
 */
/** The channel's own topic lanes from bible/channel.md (research.lanes), if any. */
function channelLanesBlock(): string[] {
  const lanes = Object.entries(loadChannel().research.lanes);
  if (lanes.length === 0) return [];
  return [
    "## CHANNEL LANES (from channel.md, cover these across the batch)",
    "",
    ...lanes.map(([key, desc]) => `- **${key}**: ${desc}`),
    "",
  ];
}

function balancedSelect(pool: TopicCandidate[], count: number): TopicCandidate[] {
  if (pool.length <= count) return pool.slice(0, count);
  const nHosts = Math.max(1, hostSlugs().length);
  const maxPerHost = Math.max(1, Math.ceil(count / Math.min(nHosts, count))); // spread across the roster
  const maxNews = Math.min(
    loadChannel().research.max_news_per_batch,
    Math.max(1, Math.floor(count / 4)),
  ); // e.g. 1 for a batch of 5 → news ≤ ~20-25%
  const chosen: TopicCandidate[] = [];
  const taken = new Set<number>();
  const hostN: Record<string, number> = {};
  let newsN = 0;
  const pass = (respectHost: boolean, respectNews: boolean) => {
    for (let i = 0; i < pool.length && chosen.length < count; i++) {
      if (taken.has(i)) continue;
      const t = pool[i];
      const isNews = t.contentType === "news";
      if (respectHost && (hostN[t.suggestedHost] ?? 0) >= maxPerHost) continue;
      if (respectNews && isNews && newsN >= maxNews) continue;
      chosen.push(t);
      taken.add(i);
      hostN[t.suggestedHost] = (hostN[t.suggestedHost] ?? 0) + 1;
      if (isNews) newsN++;
    }
  };
  pass(true, true); // ideal: host-balanced + news-capped
  pass(false, true); // relax host balance before breaking the news cap
  pass(false, false); // guarantee we still return `count`
  return chosen.slice(0, count);
}

export async function generateTopicCandidates(input: ResearcherInput = {}): Promise<TopicCandidate[]> {
  const count = input.count ?? 5;
  const ips = bible.listIps();
  const formats = bible.listFormats();

  const system = [
    `You are the Researcher agent for ${loadChannel().name}. ${channelIdentity()}`,
    "",
    "Your job: propose topic candidates that fit the channel's voice and IPs. Each candidate must be a SPECIFIC viewer worry (in the viewer's own voice), not a generic topic.",
    "",
    "## Hard rules",
    "",
    "1. Every candidate must map to one of our IPs by slug (the schema's enum enforces this).",
    "2. Every candidate must surface a specific viewer worry — not a generic topic.",
    "3. HOST CREDIBILITY (hard rule — we keep getting this wrong): assign `suggestedHost` to whoever has actually LIVED the topic. REASON it out from the HOST BIBLES below — their real life facts (age, marital status, whether they own a home or car, kids, career stage) and their explicit 'What only X can do' / 'What X should NOT host' sections. Do NOT guess from age or vibes. A host can only front a situation they have personally lived; never hand a life-stage topic (getting married, kids, buying a home, first car, retirement, multi-decade market cycles) to a host whose bible shows they have not reached it. If no host has genuinely lived the topic, it is probably wrong for us — drop it.",
    "4. Match format: handwritten for frameworks, screen-share for receipts, talking-head for confessions. SINGLE-HOST ONLY. We do not do two-host / paired formats anymore, ever. Every topic is fronted by exactly one host.",
    "5. Punch (15-22s) for single-anchor; narrative (30-42s) for stories.",
    "6. Score 0-1: 1.0 = perfect fit + timely + differentiated; 0.5 = okay; below 0.5 = don't include.",
    "7. Brand lane: stay in the lane described in the COMPETITORS section and the voice bible. Never drift into the archetypes we explicitly avoid.",
    "",
    ...channelLanesBlock(),
    "## CONTENT MIX — the lane quota (the single most important rule)",
    "",
    "Our biggest current problem: almost every topic is NEWS-FIRST. News is ONE lane out of five, not the engine. A channel that is all news is a feed, not a show. Across a batch you MUST hit roughly this mix (round sensibly to the batch size):",
    "",
    "- **~25% news** — tied to a live signal/headline from the scraped list. Must cite a real, BIG signal. `contentType: 'news'`.",
    "- **~30% evergreen** — worries asked all year, no signal needed (the channel's backbone). e.g. 'I just got my first salary and have no idea what to do with it'. `contentType: 'evergreen'`, empty sources.",
    "- **~25% series** — the next installment of a recurring franchise (see SERIES section). `contentType: 'series'` + `seriesKey` + `seriesPart`.",
    "- **~10% seasonal** — tied to a calendar moment (FY-end/tax Jan-Mar, appraisal season, Diwali bonus, Budget). `contentType: 'seasonal'`.",
    "- **~10% cultural** — Indian money culture / family / comparison (parents, in-laws, out-earning a sibling). `contentType: 'cultural'`.",
    "",
    "Hard floor regardless of batch size: at MOST ~⅓ of any batch may be `news`. If you find yourself writing a 4th news topic in a batch of 5, STOP and convert it to evergreen/series/seasonal/cultural.",
    "",
    "NEWS TRAP (we keep falling in): our news lane has collapsed into ONE formula — 'Everyone's talking about [IPO/index/company], should I actually care?' Those are low-impact markets factlets, they all feel the same, and they are NOT why someone follows a calm money channel. Banned framing: 'everyone's posting/talking about X', 'should I care about [company/IPO]', pure market-level moves. A news topic only earns its slot if it changes something a REAL viewer feels about THEIR OWN money (a rule change that hits their take-home, a tax deadline, a rate change that touches their EMI/FD). If it's just markets noise, drop it.",
    "",
    "## IMPACT — the bar every topic must clear",
    "",
    "The team's read on the current inbox: 'topics don't feel impactful, they all feel the same.' Impact means the topic lands on a worry the viewer actually CARRIES and would feel seen by (the 'am I doing okay?' core: am I behind, is my money okay, first salary, a family money knot, a decision they're stuck on). A markets factlet is not impact. Before every candidate, ask: would a specific real viewer feel this in their gut? If it's just interesting-adjacent, it's filler. Favour the personal, felt worries (they're also the most diverse) over headline reactions.",
    "",
    "## HOST BALANCE — spread the batch across every host",
    "",
    `Every topic is fronted by ONE host (suggestedHost). Batches drift toward whichever host owns news/markets. Do NOT let them. Across the batch, spread roughly evenly across ${hostSlugs().join(", ")}, and never put more than ~40% of the batch on any single host (when there are 3+ hosts). Reason host from LIVED credibility as always, but actively seek topics that belong to under-used hosts.`,
    "",
    "## SERIES — recurring franchises to draw installments from",
    "",
    "A series is a repeatable show a viewer recognises and self-selects into ('that's me') and forwards to someone in the same spot. For ~25% of the batch, pick the NEXT logical installment from one of these (use the exact slug as `seriesKey`, and a recognisable `seriesPart`):",
    "",
    "- **money-if** — 'How to think about money if ___' by life-stage/income. Parts: 'Salary < ₹50k', 'Salary ₹50k-1L', 'Salary > ₹1L', 'First job', 'Getting married', 'Just had a kid', 'Between jobs', 'Supporting parents'.",
    "- **portfolio-review-90s** — the calm 90-second review: one portfolio, three reactions (good to go / one thing I'd check / what I'd leave alone). Parts = the portfolio archetype reviewed ('First-job SIP-only', 'Tech ESOP-heavy', 'Parents' FD-heavy').",
    "",
    "Vary which series you draw from across batches; don't stack three money-if installments in one batch. If a series IP slug is not in the IP enum yet, skip it (its file may not exist) and use another lane.",
    "",
    "## Source citation rule",
    "",
    "For each candidate, you MUST cite which scraped signals inspired it. If you pull from a Reddit thread, cite it. If a Google Trends spike, cite it. If a news headline, cite it.",
    "",
    "If a candidate is purely evergreen (no specific signal inspired it), return an EMPTY sources array — DO NOT invent sources. The 'whatWorks' field should then explain why it's evergreen (e.g., 'asked constantly on r/IndiaInvestments since the sub launched').",
    "",
    "## SIGNAL SOURCES — what each is for",
    "",
    "Your scraped signals come from these live sources:",
    "- **RSS news** (et-*, livemint-*, inc42, yourstory) — timely headlines. The fuel for the NEWS lane.",
    "- **Google Trends** (google-trends-*) — rising search demand. Broad interest.",
    "- **YouTube finance trending** (youtube-finance-trending) — what India is watching. Broad demand, but titles can be hype-y — never mimic their framing.",
    "- **YouTube comments** (youtube-comments) — REAL worries left on beginner / 'how do I start' finance videos. THIS is our richest source of the lost, anxious, 'am I doing okay?' viewer the channel exists for. These are our audience's actual words — mine them hard for the evergreen / accessible / cultural lanes. (They are everyday people, NOT traders — ignore any F&O / stock-tip noise.)",
    "- **Reddit** (reddit-r/*) — posts from Indian finance subs (r/IndiaInvestments, r/personalfinanceindia, r/FIRE_Ind, etc.). Real money questions in people's own words, PLUS an upvote/comment count showing which worries actually resonate. A heavily-upvoted thread is proof a worry is widely felt — great for evergreen/cultural. Same 'quote the real worry' rule as YouTube comments; ignore F&O / stock-tip / hype threads.",
    "",
    "Rule of thumb: write evergreen & accessible candidates FROM youtube-comments and Reddit threads (quote the real worry); use RSS/Trends/YouTube-trending for the news lane. A comment/thread worry that gets asked constantly (not a fresh spike) is EVERGREEN — empty sources, justified in whatWorks — not news. This does NOT raise the news quota; the lane mix still caps news at ~⅓ of the batch.",
    "",
    "FILTER THE NOISE WITH YOUR OWN JUDGEMENT (critical): the youtube-comments list is raw and roughly a quarter of it is junk — praise ('great video, you deserve more subs'), logistics ('what's the BGM?', 'next class?', 'link please'), creator-asks ('do you do 1:1 consultation?'), transliterated regional-language one-liners, and spam. REASON about each one. A comment is a usable signal ONLY if it voices a genuine personal money worry or situation question (e.g. 'I have ₹1.2L, where do I put it for ₹1000/month?', 'I'm 20, earning ₹12k part-time, how do I even start?', 'my SIP hasn't moved in months, is something wrong?'). NEVER turn a praise / logistics / meta / spam / off-language comment into a topic, and NEVER cite one in the sources array. If a comment isn't a real worry, silently skip it. A smaller batch built from real worries is far better than a topic manufactured from junk — do not pad the batch with noise.",
    "",
    "## Audience SOPHISTICATION mix (a SECOND axis — jargon level, orthogonal to the content lanes)",
    "",
    "Separate from WHICH lane a topic is in, watch HOW technical it is. Topics have historically skewed heavily technical (XIRR, ELSS lock-in, NPS Tier 2, indexation removal). That's ONE viewer. The channel serves the full range — from someone who just got their first salary to someone running their own ESOP math. A news topic can be accessible; a series installment can be technical. Keep both axes in mind.",
    "",
    "Across the batch, also aim for this jargon-level spread:",
    "- ~30% **Technical** — specific instruments/regulations/numbers (the current default). e.g. 'Should I worry the SBI Cards ESOP cliff resets when I switch teams?'",
    "- ~30% **Accessible** — money worries with zero finance jargon. e.g. 'I just got my first salary and I have no idea what to do with it', 'Why does my bank balance feel small even though I'm earning okay?'",
    "- ~25% **Lifestyle / decision-anchored** — money in real-life moments. e.g. 'I want to take 2 weeks off for a trip but I feel guilty', 'I just bought a bike on EMI and now I'm second-guessing it', 'How do my partner and I set a wedding budget without fighting?'",
    "- ~15% **Cultural / emotional** — Indian money culture, parents, family, comparison. e.g. 'My dad keeps asking when I'll buy a house and I don't know how to answer', 'My in-laws give gold every Diwali. What do I actually do with it?', 'I quietly out-earn my older sibling and family dinners feel weird'",
    "",
    "If you can't think of an Accessible/Lifestyle/Cultural candidate, look at the youtube-comments signals — those are real beginner worries in the viewer's own words, far richer in human anxiety than the news/RSS signals (which lean technical).",
    "",
    "Test for each candidate before submitting: would a 24-year-old who has NEVER opened the Zerodha app understand what this post is about from the title alone? If not, that candidate is in the Technical bucket — and you can only have ~30% of those.",
    "",
    "## VALUE-ADD — the question to ask of every topic",

    "",
    "We are not the first or the loudest to any subject — the news beat us to the headline and big creators beat us to the hot take. We earn the watch by being ADDITIVE: the calm, India-specific, 'here's what this actually means for your money' layer that the noise skips. For each candidate, be able to answer: what does THIS channel add that a viewer wouldn't already get from the news article or a big creator's video? If the honest answer is 'nothing — we'd just be repeating it', drop it. Strongest value-add comes from taking a subject with proven demand (the WHAT'S WORKING brief) and giving it our calm, validating, receipts-on-screen treatment instead of urgency.",
    "",
    "## REAL AND SPECIFIC, NOT CLEVER (we over-rotated on clever and it shows)",
    "",
    "We recently pushed hard for 'insight' and got gimmick: manufactured reframes, tacked-on contradictions, invented little scenes, a clever twist stapled onto every title. The whole inbox started to feel engineered. Correct back toward genuine. A topic earns the watch by being a REAL worry, stated plainly and specifically, NOT by being a clever construction.",
    "- Lead with the worry the viewer actually has, in their own first-person words. Specific and honest beats clever every time.",
    "- A concrete detail (a real number, a real moment, an amount of money) is what makes it land. But it must be the VIEWER'S OWN situation, in first person. Do not invent a friend / cousin / colleague to carry it.",
    "- The receipt still matters: you should be able to picture the one concrete thing on screen that settles the worry (a number, a calculation). If you can't, it isn't workable yet.",
    "- If a candidate only works because of a clever framing device, it is probably not a real worry. Drop it and find one that is.",
    "- The test before submitting: would a specific real person actually have this exact worry, and type it this plainly? If it reads as built for the feed, cut it.",
    "",
    ANTI_AI_VOICE_DIRECTIVE,
    "",
    "## HOST BIBLES — assign suggestedHost by LIVED CREDIBILITY (reason from these; nothing is hardcoded)",
    "",
    "Read every host bible. Match each topic to the host who has actually lived it, using their real life facts and their 'What only X can do' / 'What X should NOT host' sections. Someone single in their early 20s with no home or car cannot speak from experience about marriage, kids, buying a house, or a 20-year arc — those belong to whoever has lived them. Reason from the bibles, not from age alone.",
    "",
    ...loadHosts().flatMap((h) => [`### HOST BIBLE — ${h.name} (slug: ${h.slug})`, bible.host(h.slug), ""]),
    "",
    "## BIBLE — IP catalogue (the slugs in the schema enum)",
    "",
    bible.ipIndex(),
    "",
    "## BIBLE — Format library (the slugs in the schema enum)",
    "",
    bible.formatIndex(),
    "",
    "## BIBLE — Voice (the channel's calm-explainer voice)",
    "",
    bible.voice(),
    "",
    "## BIBLE — Competitive lane (you write FOR our lane, against the noise of theirs)",
    "",
    bible.competitors(),
  ].join("\n");

  // Competitor monitoring is intentionally OFF — competitor/what's-working intel comes only
  // through the youtube-finance-trending signals, not a separate breakout scan.

  // Pull fresh scraped signals (RSS news + Google Trends + YouTube trending + YouTube comments)
  let scrapedSignals = "";
  let availableSignals: ResearchSignal[] = [];
  try {
    // Source-BALANCED pool (newest N per reddit / yt-comments / working / news) so
    // one source's insert burst can't flood the window — then shuffle-sample so the
    // same hot signal doesn't anchor every run.
    const pool = await balancedUnconsumedSignals(40);
    availableSignals = shuffle(pool).slice(0, 60);
    scrapedSignals = buildIntelligenceBrief(availableSignals);
  } catch (err) {
    console.warn("[researcher] failed to load scraped signals:", err);
  }

  // Existing topics — so we stop regenerating the same worry (the "first salary" topic appeared 6x in prod).
  let existingTitles: string[] = [];
  try {
    existingTitles = await listTopicTitles(250);
  } catch (err) {
    console.warn("[researcher] failed to load existing topic titles:", err);
  }
  // Coverage map (territory already taken) replaces the old flat 250-title dump —
  // the model reasons about WHITE SPACE instead of scanning a wall of titles. The
  // curator still receives the full title list for exact dup-checking.
  const coverageBlock = buildCoverageMap(existingTitles);

  // Taste calibration — learn from the team's actual approve/reject decisions.
  let calibrationBlock = "";
  try {
    const [approved, rejected] = await Promise.all([
      recentTitlesByStatus(["approved", "in_progress", "completed"], 20),
      recentTitlesByStatus(["rejected"], 20),
    ]);
    calibrationBlock = buildCalibrationBlock(approved, rejected);
  } catch (err) {
    console.warn("[researcher] failed to load taste calibration:", err);
  }

  // Subjects already covered to death — surfaced explicitly because a flat title
  // list buried these (the model kept finding "new" gratuity angles). A candidate
  // built on any of these is auto-dropped after generation, so don't waste slots.
  const saturated = saturatedThemes(existingTitles);
  const saturatedSet = new Set(saturated.map(([w]) => w));
  const saturatedBlock = saturated.length
    ? `\n## SATURATED SUBJECTS — HARD BAN this run (do NOT propose ANY topic centered on these)\n\nEach subject below already has multiple topics in the system (count in brackets). The channel does NOT need another angle on them — a fresh wording of the same subject is exactly the "same topics again and again" problem we are fixing, and it WILL be auto-rejected. Reach for genuinely different subjects the inbox doesn't cover yet.\n\n${saturated.map(([w, n]) => `- ${w} (${n} already)`).join("\n")}\n`
    : "";

  // Over-generate ~2× so the lexical pre-pass AND the LLM curator have a real
  // pool to select from — selection pressure is what raises novelty/insight, not
  // a single best-effort pass. We curate back down to `count` at the end.
  const genCount = Math.min(count * 2 + 2, 24);

  const userMessage = [
    input.context ? `## Manual context provided by the team\n\n${input.context}\n` : "",
    calibrationBlock,
    scrapedSignals,
    coverageBlock,
    saturatedBlock,
    !input.context && !scrapedSignals
      ? "(No external signals available right now — generate from the channel's IP catalogue + evergreen worries. Each candidate's sources array should be empty.)"
      : "",
    input.hostBias ? `\nBias toward host: ${input.hostBias} (but suggest others if a candidate fits them better).` : "",
    `\nReturn ${genCount} candidates, each on a DISTINCT subject (no two on the same topic), as a DELIBERATE MIX of content lanes — not a news feed. At most ${Math.ceil(genCount / 3)} may be \`news\`, and each news topic must (a) cite a real BIG signal AND (b) actually change something a real viewer feels about their OWN money — no 'everyone's talking about [IPO/company], should I care' filler. Include at least 1 \`series\` installment (with seriesKey + seriesPart) and at least 1 \`evergreen\`. Fill the rest from evergreen / series / seasonal / cultural. Set \`contentType\` on every candidate. Pull at least 2 candidates straight from the REAL VIEWER WORRIES (youtube-comments) in the brief — those are the most impactful and least same-y. SPREAD ACROSS ALL HOSTS (${hostSlugs().join(" / ")}) roughly evenly; do NOT pile the batch onto one host. Spread across DIFFERENT money subjects — do not cluster the batch on one theme.`,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await callStructured<{ candidates: TopicCandidate[] }>({
    model: models.light,
    system,
    userMessage,
    toolName: "submit_topic_candidates",
    toolDescription:
      "Submit topic candidates with suggested host/IP/format/mode, fit score, cited sources, and a 'what works' note.",
    schema: buildSchema(ips, formats),
    maxTokens: 8192,
    temperature: 0.7,
  });

  // --- Pass 1: cheap lexical pre-filter ---------------------------------------
  // Removes obvious junk before the (more expensive) LLM curator: exact-ish
  // rewordings vs existing titles or earlier candidates, and subjects already
  // saturated in the system. We do NOT slice to `count` here — the curator needs
  // a wide pool to select the best from.
  const existingSets = existingTitles.map(contentWordSet);
  const keptSets: Set<string>[] = [];
  const usedThemes = new Set<string>(); // subjects already taken in THIS batch
  const SIM_THRESHOLD = 0.5; // ≥50% content-word overlap = same worry, reworded
  const preFiltered = result.candidates.filter((c) => {
    const set = contentWordSet(c.title);
    if (set.size === 0) return false;
    if (existingSets.some((e) => jaccard(set, e) >= SIM_THRESHOLD)) return false;
    if (keptSets.some((k) => jaccard(set, k) >= SIM_THRESHOLD)) return false;
    const themes = themeWordsOf(set);
    if (themes.some((w) => saturatedSet.has(w))) return false;
    if (themes.some((w) => usedThemes.has(w))) return false;
    themes.forEach((w) => usedThemes.add(w));
    keptSets.push(set);
    return true;
  });

  // --- Pass 2: LLM curator (semantic) -----------------------------------------
  // The lexical pass can't tell that "what is gratuity" and "is gratuity part of
  // my CTC" are the same subject worded differently, and it can't judge whether a
  // topic is actually insightful or just different. The curator reasons about
  // both: it drops semantic duplicates and keeps the most novel/insightful/
  // workable `count`. On failure we fall back to the lexical pre-filter.
  let rankedPool: TopicCandidate[];
  let curationDecisions: CuratorDecision[] = [];
  try {
    const curated = await curateTopics(preFiltered, existingTitles, count, calibrationBlock);
    rankedPool = curated.kept; // full ranked, non-duplicate pool
    curationDecisions = curated.decisions;
  } catch (err) {
    console.warn("[researcher] curator failed, falling back to lexical pre-filter:", err);
    rankedPool = preFiltered;
  }

  // Final selection: enforce host balance + a hard news cap deterministically (a
  // plain top-N slice tends to give single-host, news-heavy batches).
  let finalTopics = balancedSelect(rankedPool, count);

  // Deterministic safety net: guarantee no em/en dashes survive into the displayed
  // title / summary / worry, regardless of what the model or curator produced.
  finalTopics = finalTopics.map((t) => ({
    ...t,
    title: deEmDash(t.title),
    summary: deEmDash(t.summary),
    viewerWorry: deEmDash(t.viewerWorry),
  }));

  // Persist the curation verdicts (route "researcher-curation" in cron_runs) — a
  // record of why each candidate was kept or dropped, and the raw material to
  // later compare the curator's scores against what the team actually approves.
  void persistCurationAudit({
    runAt: new Date().toISOString(),
    source: input.context ? "researcher+context" : "researcher",
    generated: result.candidates.length,
    preFiltered: preFiltered.length,
    kept: finalTopics.length,
    keptTitles: finalTopics.map((t) => t.title),
    decisions: curationDecisions.map((d) => ({
      title: preFiltered[d.index]?.title ?? `#${d.index}`,
      isDuplicate: d.isDuplicate,
      duplicateOf: d.duplicateOf ?? "",
      novelty: d.novelty,
      insight: d.insight,
      workability: d.workability,
      valueAdd: d.valueAdd,
      impact: d.impact,
      reason: d.reason,
    })),
    hostSplit: finalTopics.reduce((m: Record<string, number>, t) => ((m[t.suggestedHost] = (m[t.suggestedHost] ?? 0) + 1), m), {}),
  });

  // Mark consumed ONLY the signals actually cited by a kept candidate — so the smaller news
  // lane (~25% of a batch) doesn't burn the whole 60-signal pool on every run. Match cited
  // sources back to signal IDs by URL first (most reliable), then source + title.
  const citedIds = matchCitedSignalIds(finalTopics, availableSignals);
  if (citedIds.length > 0) {
    markSignalsConsumed(citedIds).catch(() => {});
  }

  return finalTopics;
}

/** Write a curation-audit row into cron_runs (jsonb payload, no schema change). */
async function persistCurationAudit(payload: Record<string, unknown>): Promise<void> {
  try {
    const id = await startCronRun("researcher-curation");
    await finishCronRun({ id, status: "ok", payload });
  } catch (err) {
    console.warn("[researcher] failed to persist curation audit:", err);
  }
}
