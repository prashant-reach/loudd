# IP: The 90-Second Review

> **A tight, repeatable review playbook that extends Open Books. Take one real portfolio (the host's own first, viewer-submitted later and anonymized) and give exactly three calm reactions: what's good to go and why, the one thing worth a check and how, and what to leave completely alone.** Branded as "the 90-second review." Highly saveable because the three-reaction frame is portable, and highly sendable because the viewer wants a friend to run their own book through it.

**Owners**: All three hosts, rotating (extends `open-books.md`).
**Cadence**: Weekly (slots alongside the bi-weekly Open Books, this is the faster, more repeatable cousin).
**Mode**: Recurring playbook (a structured variant of Open Books).

---

## Relationship to Open Books

This IP is Open Books with a fixed frame and a faster promise. Open Books is the slow, full walk-through of one portfolio as calibration. The 90-Second Review is the repeatable format viewers learn to expect: same three reactions every time, run on any book. Where Open Books shows a whole portfolio's story, this shows three quick calls and a frame the viewer can re-use on their own holdings tonight.

Same compliance rules as Open Books. Same PII redaction. Same "calibration, not advice" posture. The difference is the rigid three-reaction structure and the branded speed.

## The three reactions (the whole format)

Every post is these three, in this order, on one real portfolio:

1. **✅ Good to go (and why)**: one or two holdings that are genuinely fine for this person at this stage. Not "good stock," but "good fit, here's the reasoning." The viewer learns what "fine" looks like.
2. **🔧 One thing I'd check (and how)**: exactly one. Not a list of problems. One holding or one gap worth a second look, plus the specific way to check it themselves. The check is the saveable beat.
3. **🌱 What I'd leave completely alone**: the permission beat. The holding that looks "wrong" but isn't worth touching. This is the calm move that no other finance content makes. Most content tells you to optimize everything. This tells you what to ignore.

One ✅, one 🔧, one 🌱. The discipline of exactly one each is the brand. The moment it becomes "here are four things I'd check," it's just another portfolio-roast video.

## Important length note (read this before writing any installment)

The "90 seconds" is the **editorial promise and the branding** of a fast review. It is **not** the literal runtime. The channel caps Reels at narrative mode 30-42s, and `platform-notes.md` bans the 45-60s range outright (the algorithm down-ranks past 42s). So:

- **Actual runtime stays within narrative mode (30-42s).** The three reactions are written tight to fit. "90-second review" is the editorial framing of "a fast, three-call review," the way a recipe says "5-minute breakfast" that takes seven.
- **The on-screen branding can say "90-second review"; the script and edit deliver in 30-42s.** No installment ships at 45-60s on Reels.
- **Possible future exception (team can enable):** a genuine 60-90s longer-form variant for a different surface (a longer cut for the feed grid, IGTV-style, or a YouTube Shorts mirror where the length ceiling differs). This is **off by default.** If the team decides to run a true long-form 90-second cut, it must be explicitly enabled and tagged `length_exception: longform-90s` in frontmatter, with sign-off, because it breaks the standing Reels length policy. Until then, every installment is 30-42s.

## Anti-patterns specific to this IP

- ❌ More than one 🔧 check. The single check is the entire discipline. Two checks and it becomes a roast.
- ❌ Skipping the 🌱 "leave it alone" reaction. That beat is the calm differentiator. Without it, this is just a critique format.
- ❌ "Here's what's wrong with this portfolio" framing (inherited from Open Books anti-patterns). The frame is three calm reactions, not a verdict.
- ❌ Recommending a specific stock or fund to buy. The check says how to look, never what to swap to.
- ❌ Round portfolio numbers ("about ₹50 lakh"). Specific or don't say it.
- ❌ Letting the runtime drift to 45-60s to "fit everything." If it doesn't fit in 42s, cut the explanation, not the length policy.
- ❌ Implying the viewer should mirror the host's allocation.
- ❌ Comparing portfolio sizes between hosts or between viewers.
- ❌ Hiding the embarrassing holding. The 🌱 "leave it alone" beat is often the embarrassing one, and that honesty is the point.

## Format defaults

- **Default format**: `screen-share-with-face` (host's own book on screen, three reactions over it). Single host only.
- **PII redaction**: account holder name blurred; broker name visible; holding names visible (same as Open Books).
- **Number highlights**: every rupee figure and weight % boxed in the edit. The three reaction icons (✅ 🔧 🌱) are on-screen anchors.
- **Length**: narrative mode (30-42s). See the length note above. Never 45-60s.
- **Music**: none (matches Open Books).
- **Carousel companion**: strong fit and mandatory. Three slides for the three reactions plus a frame slide ("run your own book through these three"). The frame is what gets saved.
- **Branding**: the "90-second review" wordmark sits in the cover frame and as a recurring overlay, so the series is recognizable in the grid.

## Sample hooks (drafts, in each host's voice)

1. *"This is my own portfolio at 27: two index funds, one flexi-cap, and a tiny bit of digital gold from a Diwali gift. I'm going to do the 90-second review on it: one thing that's fine, one thing I'd check, and one thing I'm leaving completely alone even though it looks wrong."* (Maya)
2. *"My book has 10% in gold that I can't fully justify and a PPF I keep extending out of habit. Let me run the 90-second review on my own holdings, and yes, I'm going to tell you which one I'm choosing to leave alone."* (Ravi)
3. *"My NPS, an ELSS I bought in a March panic in 2016, and a small-cap fund I'm slightly embarrassed about. 90-second review on my own holdings. The embarrassing one is the one I'm leaving completely alone, and I'll tell you why."* (Neel)

## Required script frontmatter

```yaml
ip: portfolio-review-90s
extends: open-books
mode: "A_own | C_viewer_submission"
host: "maya | ravi | neel"
length_exception: null                           # null = standard 30-42s Reel; "longform-90s" only if team-enabled with sign-off
reaction_good_to_go:
  holding: "the holding that's fine"
  why: "the reasoning that shows the viewer what 'fine' looks like"
reaction_one_check:
  holding: "the single holding/gap worth a look"
  how: "the specific way the viewer can check this themselves (the save beat)"
reaction_leave_alone:
  holding: "the holding that looks wrong but isn't worth touching"
  why: "why leaving it alone is the calm move"
cover_text: "the 90-second review"                # ≤7 words, branded wordmark
disclaimer_caption: "These are my own holdings. Not advice, calibration only."
```

## Compliance / regulatory notes

- **SEBI**: hosts can show and discuss their own holdings; they cannot recommend specific stocks or funds to buy. The 🔧 check says *how to look*, never *what to switch into*.
- **Caption disclaimer mandatory**: *"These are my own holdings. Not advice, calibration only."*
- **Viewer-submitted (Mode C)**: anonymize completely, same as Open Books Mode C, capped at high-effort cadence.
- **Brand or company**: never mentioned. The portfolio is personal, not a company surface, and there is no CTA to any company property.
- **No outcome guarantees**: the review calibrates, it does not promise a result.
