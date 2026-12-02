# Anti-Patterns — Hard Constraints

These are **machine-enforced**. The Linter agent rejects any output that matches these patterns before it reaches the human review queue.

If a violation is intentional (rare brand drop, satirical reference), it must be tagged `lint:override=<reason>` in the script frontmatter.

---

## A. Brand-push violations (zero tolerance)

These are why the linter exists in the first place. The channel is a person-to-person channel, **not** a marketing surface for whatever company or product sits behind it. The brand terms to block live in `channel.md` under `brand_terms`.

| Pattern | Why it fails |
|---|---|
| Any mention of a term from `brand_terms` (channel.md) in the script body | Channel must stay personal, not brand-owned |
| "Our company / our startup / our app" (when referring to the business behind the channel) | Same |
| "Someone on your side" *used as a tagline drop* | The phrase is okay in genuine context, banned as positioning |
| Any CTA pointing to a company or product property | This is not a marketing surface |

**Allowed exception**: rare, explicitly tagged "brand drop" posts where one of the three is announcing something genuinely newsworthy about the company. Tagged `post_type: brand_drop` in frontmatter, capped at ≤1 per month.

---

## B. Sales/marketing CTAs (zero tolerance)

| Pattern | Detection regex (loose) |
|---|---|
| "DM me / DM us / slide into DMs" | `/\bdm (me\|us)\b/i` |
| "Link in bio" | `/link in bio/i` |
| "Comment X for Y" (lead-gen pattern) | `/comment ['""]?\w+['""]? (to\|for) /i` |
| "Tap the link" / "Tap below" | `/tap (the\|below)/i` |
| "Sign up / register / subscribe" | `/\b(sign up\|register\|subscribe)\b/i` |
| "Save this for later" *as a CTA* | `/save (this\|it) for later/i` — the algorithmic begging tell |
| "Smash / hit that follow / like" | `/(smash\|hit) (that\|the)/i` |
| "Don't forget to follow" | `/don'?t forget to (follow\|subscribe)/i` |

---

## C. Preachy openers (zero tolerance)

The "5 things" / "you must" / "here's why most people fail" registers as guru immediately. The viewer scrolls.

| Pattern |
|---|
| "Here are N things…" / "N reasons why…" |
| "You must / you should never / you have to" *as the opening line* |
| "Most people don't know this but…" |
| "Today I'm going to teach you…" |
| "Let me tell you something…" |
| "I'm about to blow your mind…" |
| "If you're not doing X, you're losing money" |
| "If you're earning ₹X LPA and not doing Y, you're already behind" — *the saturated 2025–26 frame* |
| "Your parents were wrong about money" — generational-bait, every creator runs it |
| "I'm going to make you rich in 60 seconds" — outcome promise, low trust |

These are okay *inside* the script when contextual. Banned as the hook.

---

## C.1 Dead hook patterns (zero tolerance — saturated to the point of negative signal)

Even though the *form* is fine, these specific patterns have been over-served in Indian finance content and now signal "remix creator" to the audience. Banned as hooks unless the script has a fundamentally new twist.

| Pattern | Why it's dead |
|---|---|
| "POV: you're [age], earn ₹X LPA, and…" | One Gen-Z creator defined this format and every reaction-baiter copied it |
| "My dad worked X years. His corpus was ₹Y. Mine, at [age], is ₹Z." | The signature of the big contrarian accounts; reads as humble-flex |
| "If your salary doubled tomorrow, would you be rich?" | The polished-explainer accounts ran the question-frame-shift dry |
| "Nobody at my fintech job had a portfolio" *without naming the company* | "At my fintech job" is corporate-safe-mode; only works with a specific name |

---

## C.2 Humble-flex (hard fail — invisible until you see it everywhere)

The dominant unfollowable pattern of 2025–26 Indian finance Insta. The form: state a flex, then attach a "but here's what I sacrificed / but here's how hard it was" qualifier. The qualifier doesn't soften the flex — it amplifies it while protecting the host from looking arrogant.

| Pattern | Example |
|---|---|
| Flex + sacrifice qualifier | "I made ₹1cr by 22 but here's everything I gave up…" |
| Flex + confused-parent line | "I have a crore and my dad genuinely doesn't believe me" *if presented as the punchline* |
| Flex + "people don't see this" | "Everyone sees the salary, nobody sees the 80-hour weeks" |
| Flex + relatability stretch | "Yes I have ESOPs, but I still eat Maggi" |

**Allowed exception**: when the sacrifice/cost is genuinely the *story* (numbers, named cost, specific moment) — not the deflection. Test: if you cut the flex, does the story still work? If yes, it was a story. If no, it was a humble-flex.

---

## C.3 Tier-1 college and pedigree drops as credibility

| Pattern | Why it fails |
|---|---|
| "At [elite college], we used to…" / "At [famous firm]…" *as proof of authority* | Implicit flexing; reads as gatekeeping to anyone without the same pedigree |
| Mentioning the same elite institution more than 1x per script | Name-drop fatigue |
| Using "we" with implicit "we who went to the same college" framing | Excludes the largest segment of the audience |

**Allowed**: background mentioned once as *context* for a lived experience anchor (Ravi's "in 2008 I was the one processing the FD breaks at my branch" works; "as a senior banker with twenty years' experience" wouldn't, even if true).

## C.4 "I" overuse (soft lint)

Three hosts speaking in their own POV every post will average 14 "I"s per script. Audience exhaustion guaranteed.

**Threshold**: hard cap at **8 "I" / "my" / "me" instances per script**. Above that, the linter warns and requires a rewrite to shift some "I" → "you" / scene / number.

## C.5 ESOP / equity / vesting topic fatigue (soft lint — scheduling rule)

Any roster drifts toward the topic its hosts find easiest to talk about. For a channel whose audience works in tech and corporate jobs, that is often ESOPs and startup pay. Without a cap, the channel becomes a startup-comp channel.

**Cap**: 2 posts per week on ESOP/equity/vesting topics. Linter warns if frontmatter `topic_tags: [esop|equity|vesting]` exceeds the cap in the current week.

---

## D. Generic finance clichés (soft lint — warn, don't block)

| Pattern | Why it warns |
|---|---|
| Unanchored "start your SIP today" | Generic, no personal hook |
| "Compound interest is the 8th wonder of the world" | Einstein quote everyone uses |
| "Pay yourself first" | Robert Kiyosaki tier cliché |
| "Don't try to time the market" | True but too well-trodden |
| "Multiple sources of income" | Hustle-bro tier |
| "Make your money work for you" | LinkedIn-finance tier |
| "Save money on coffee / avocado toast" | Embarrassingly tired |

These need a personal twist to pass: e.g., "compound interest is the 8th wonder…" *fails*, but "compound interest sounds like a finance-bro line until you actually see your own ₹5k SIP become ₹47k in 7 years — then it just feels unfair you weren't told earlier" *passes* because of the anchor.

---

## E. Tonal violations

| Pattern | Why it fails |
|---|---|
| Lecturing second person ("you need to understand…") | Preachy |
| Fake urgency ("STOP investing in X RIGHT NOW") | Hype-account bait, low trust |
| Manufactured outrage ("you won't believe what banks are doing") | Clickbait energy |
| Faux-humility ("I'm just a regular guy who figured out…") | Read as performative |
| Generic uplift ("anyone can be rich") | Untrue, undermines the channel |

---

## F. Structural violations

| Pattern | Why it fails |
|---|---|
| Hook longer than 1 sentence | First 1.7s rule |
| Hook line doesn't contain a number, a name, or a contradiction | Cover-frame physics |
| No `cover_text` declared in frontmatter | Cover-frame rule |
| No `save_beat` declared in frontmatter (line + time mark) | Save-trigger spec |
| No specific number anywhere in the script | "Numbers > vibes" rule |
| No personal anchor (no "I", "my", "we", or named scene) | "Anchored, never abstract" rule |
| Script length outside 35–65 words for **punch mode** (15–22s) | Pacing rule |
| Script length outside 75–130 words for **narrative mode** (30–42s) | Pacing rule |
| Scripts longer than 42 seconds | Algorithm down-ranks past 42s on Reels in 2026 |
| Closing line is a generic CTA | "Allowed closings" rule (see voice.md) |
| Closing line doesn't loop semantically back to the cover/hook | Rewatch rule |
| Same word appears 4+ times | Repetition tic |
| No `on_screen_text_beats` declared in frontmatter | On-screen text spec |
| No `audio_strategy: original \| trending` declared | Audio strategy rule |

---

## G. Topical landmines (escalate to human, never auto-publish)

These topics can be covered but require manual review:

- **SEBI / RBI policy still developing** — risk of inaccuracy
- **Specific stock recommendations** — regulatory risk in India
- **Tax advice on edge cases** (HUF, NRI, ESOPs from foreign cos) — get a CA on review
- **Crypto** — covered only as macro context, never as recommendation
- **Religion-adjacent finance** (gold-Akshaya Tritiya, "shubh muhurat" for investing) — handle without mocking, without endorsing
- **Politics-adjacent** (Budget reactions, specific schemes by ruling party) — keep analytical, no editorializing

---

## H. Host-mismatch violations

| Pattern | Why it fails |
|---|---|
| Maya talking about 20-year career arcs or past market crashes | Out of her lived experience |
| Ravi using Gen-Z Hinglish slang ("bhai, full vibe") | Inauthentic to his profile |
| Neel giving emotional money advice without a framework | Off-pattern for his voice |
| Any host claiming experience they don't have | Trust kill |

The Scriptwriter agent must match the line to the host's lived range. The Manager agent flags cross-host swaps if a line clearly belongs to one specific host.

---

## How the linter runs

1. Hard fails (sections A, B, C, F, G) — script returned to Scriptwriter with the specific violation; cannot enter human review
2. Soft fails (section D) — warning attached to the draft; human can override at review
3. Tonal/structural (E, H) — flagged for human review with severity score

**False positive policy**: if the linter blocks something we believe is genuinely fine, override via frontmatter and log the reason. We tune the linter on overrides quarterly.
