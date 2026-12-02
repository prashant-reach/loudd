# Platform Notes — Instagram Reels Mechanics

> **Refresh cadence:** Every 4 weeks. Reels mechanics shift quarterly; nothing here is static. The Analyst agent updates this file based on actual performance data from our own posts + competitor observation.
>
> **Last updated:** pre-launch baseline. The Analyst agent appends dated log entries below once the channel has its own performance data.

This file is the **living source of truth on what's currently working on Reels**. All other bibles (voice, anti-patterns, formats, IPs) reference rules that derive from what's here. When this file changes, the others may need to be updated accordingly.

---

## Retention mechanics

| Mark | Threshold | Why it matters |
|---|---|---|
| **0–1.7s** | First frame must register | Cover frame + hook line live here. If miss, the algo de-prioritizes the slot. |
| **7s** | 65% retention minimum | The first cliff. Below this, distribution stops. |
| **15s** | Save trigger window | Saves are the #1 algo signal for finance — the saveable beat must land here. |
| **27–42s** | Optimal completion window | Where retention % is healthiest and watch-time-per-impression peaks. |
| **>42s** | Algorithm down-ranks | Reels are not YouTube Shorts. 60s is a YouTube target, not ours. |

## Length policy

- **Punch mode (15–22s)**: hook + one anchor + landing. Daily default when topic has single payoff.
- **Narrative mode (30–42s)**: hook + setup + payoff + landing. Used when story/framework genuinely needs the time.
- **Banned**: anything 45–60s. The bible (`anti-patterns.md` Section F) rejects these.

## Algorithm signal ranking (current, descending for finance niche)

1. **Saves** — heaviest. Finance content lives on "I'll come back to this."
2. **Shares via DM** — second heaviest, beats public shares.
3. **Total watch time / re-watches** — total seconds matters more than retention %.
4. **Comments** (genuine, not bot)
5. **Likes** — lowest signal now; mostly social proof.
6. **Follow-from-Reel** — high quality but rare; conversion <0.5% even for hits.

---

## Hook physics

- The cover image + first 1.7s of audio = the hook
- Question hooks underperform statement hooks by ~30% for finance content in India (audience fatigued)
- POV hooks are *saturating* — high ceiling, already overserved
- Cold-open story hooks with a specific number in the first 5 words consistently over-perform
- A re-hook beat at 6–8s is required — viewers need a second reason to stay

## Cover frame doctrine

Every post declares its cover frame in script frontmatter:

```yaml
cover_text: "₹4 cr to tell them they were wrong"   # ≤7 words, has number/name/contradiction
cover_face_position: right                          # locked per host (see below)
audio_strategy: original                            # original | trending
on_screen_text_beats:
  - { time: "0.5s", text: "₹4 CRORE", style: "large-bold" }
  - { time: "8s",   text: "the answer was no",     style: "subtitle" }
save_beat:
  time: "12s"
  what: "the framework breakdown — 4 questions to ask"
```

**Face position per host (for grid recognition):**
- Maya → frame-left
- Ravi → frame-right
- Neel → frame-center

These come from the `position` key in each host's frontmatter (`hosts/{slug}.md`).

---

## Audio strategy

- **Original audio by default** for finance/explainer content. Original audio + good content compounds: the algorithm tracks the audio and surfaces future posts using it.
- **Trending audio: 1x per week per host max.** Deliberate experiment, logged in performance data. Used when the trending audio genuinely amplifies the message (rare).
- **Royalty-free music under everything**: banned. Algorithm reads this as low-effort.

## Subtitles + on-screen text

- 90% of Reels watched muted. **Subtitles are mandatory** — burned-in, large, high-contrast, max 5 words per beat.
- **Save beat must have a large overlay** — a number, a framework name, a comparison. This is what triggers the screenshot.

---

## Hashtag strategy (2026)

- **Optimal count: 4–8** (the "30 hashtags" myth is dead)
- **Mix**:
  - 1 broad (`#personalfinance`, `#indianstockmarket`)
  - 2–3 mid-niche (`#financeindia`, `#indianinvestor`, `#startupindia`)
  - 2–3 micro/branded (from `hashtags.branded` in `channel.md`, e.g. `#quietmoney`, plus a series tag such as `#moneyif`)
- Hashtags now matter more for **search** than for **discovery**. Discovery is driven by the topic graph.

---

## Caption strategy

- First line is everything — feed truncates at ~125 characters
- Captions that **repeat** the script lose. Captions that **extend** the script win:
  - Add a number not said in the Reel
  - Ask a question that's actually a question
  - Drop a related insight that didn't fit in 30s
- "Read till the end" patterns are dead — algorithm has started to soft-flag them

---

## Format vs niche-fit (current state)

| Format | Status in finance niche | Notes |
|---|---|---|
| Talking-head solo (clean cuts) | **Back in** after a year of B-roll dominance | Works for confessional, contrarian POV content |
| Screen-share-with-face | **Heavy growth** | Maya's default (real receipts: statements, EMI breakdowns, her monthly sheet) |
| Handwritten/iPad screen-share | **Underserved, high save rate** | Neel's default (frameworks drawn live, by hand) |
| Walk-and-talk | Good for casual takes, bad for explainers | Use sparingly |
| Reaction / duet (split-screen) | **Free distribution vehicle** | Ravi-owned format |
| B-roll-heavy mid-shot | Saturated, losing ground | Don't lead with this |

## Posting cadence

- **Daily** is our cadence. 2x/day is currently the sweet spot for breakout but punishing if quality drops — we stay at 1x/day until 6+ months of consistent quality data.
- **Time of day** matters less than people think. **Topic-timing** matters more — post during the news cycle (Budget day, RBI announcement, IPO listing), not "best engagement hour."

---

## Indian finance niche specifics

- **Saturation is high.** Standing out requires either (a) genuinely lived experience, (b) a contrarian POV, or (c) a format the niche hasn't run to death.
- **Over-served**: listicles, "5 things you must know," ULIP-bashing, "POV: you're 27 LPA…," dad-retirement-contrast cold opens, question-frame-shift hooks
- **Under-served**: framework content, behind-the-scenes career money, lived experience of people with long careers (Ravi's lane), generational money differences (Maya's early-career view next to Ravi's long view, as separate single-host posts)
- **Audience composition**: 1M+ Indian finance audiences are concentrated in the 9–18 LPA earner band in tier-1 and tier-2 cities (Indore, Lucknow, Pune, Jaipur as much as Bangalore/Bombay/Delhi). High-comp Bangalore is a small slice — we don't write only for it.

---

## Carousel cross-post rules

- Every script auto-produces a paired carousel (5–7 slides)
- Framework/numbers content from the script is rebuilt as carousel
- Saves at ~3x Reels rate for finance content
- Carousel cadence: every Reel gets one carousel by default; Neel-led posts get carousel as the *primary*

---

## What's changed quarterly (log entries)

> Format: `YYYY-MM-DD — observation — rule change (if any) — bible files updated`

- **(baseline)**: Reels finance niche mechanics captured from an InstaExpert critic pass. No posts to learn from yet.

---

## How this file gets updated

Updated by the **Analyst agent** every 4 weeks (or on big swings):

1. Pulls last 28 days of post performance from our own Reels
2. Compares retention curves to baseline
3. Identifies what changed (hook patterns, lengths, formats, audio)
4. Drafts updates to this file for human review
5. On approval, also drafts updates to dependent bibles (voice.md, anti-patterns.md, host pages, format library)

The Manager agent flags any rule conflicts between this file and others during script generation.
