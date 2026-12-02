# IP: Open Books

> **Portfolio reviews — not "look at my returns" but "here's what one specific real portfolio looks like, and what 'normal' might mean for you."** The hosts open their own books first (highest authenticity), then move to viewer-submitted portfolios as the channel grows.

**Owners**: All three hosts, rotating.
**Cadence**: Bi-weekly (one Open Books per ~10 days).
**Mode**: Flagship.

---

## Why this IP exists

Viewers don't actually know what *normal* looks like for someone in their situation. They imagine other people have "figured it out" and worry their portfolio is wrong. Open Books gives them comparison points — and lets them see that even the hosts' portfolios contain mistakes, illiquid bets, and "I should've sold this in 2019" holdings.

The IP isn't about *what to buy*. It's about giving the viewer a calibration point for their own portfolio.

## Modes

### Mode A — Own Book (default)
Host opens their own portfolio (anonymized to comfort level) and walks through it calmly. Highlights:
- What's working as expected
- What's *not* working and they haven't fixed
- The holdings they'd describe as "embarrassing but still there"
- The reasoning behind the allocation, including the parts that don't have great reasoning

### (No Mode B)
There is no two-host peer walk-through. Every post is fronted by a single host, so the modes are A and C only.

### Mode C — Viewer Submission (later, once the channel has an engaged audience)
Viewer DMs a portfolio screenshot anonymized. Host walks through it on camera, calmly, naming what looks fine and what might be worth a check. Cap: 1 per month — high-effort.

---

## Anti-patterns specific to this IP

- ❌ "Here's what's wrong with this portfolio" framing — too judgmental
- ❌ Implying viewers should mirror the host's allocation
- ❌ Generic "diversification is important" preachy frames
- ❌ Recommending specific funds/stocks
- ❌ "If you're not doing X, you're losing money" framing
- ❌ Round portfolio sizes ("about ₹50 lakh") — specific or don't say
- ❌ Hiding the embarrassing holdings (those are the most useful)
- ❌ Comparing portfolio sizes between hosts

## Format defaults

- **Default format**: screen-share-with-face (the host's own book on screen). Single host only.
- **PII redaction**: account holder name blurred; broker name visible; holding names visible
- **Number highlights**: every rupee figure boxed/highlighted in edit
- **Music**: none
- **Carousel companion**: mandatory — slides = holdings + the calm context for each
- **Length**: narrative mode (30–42s); these need the walk-through time

## Sample hooks (drafts — in new voice)

1. *"This is my whole portfolio at 27. A little under ₹6 lakh, most of it in two index funds, and one stock I panic-sold half of and still think about. I want to show you what I see when I look at it, and the conversation I have with myself about whether any of it should change."* — Maya
2. *"I paid into an endowment policy from 2007 to 2022. The math said I should've stopped it by 2010. I didn't. Let me walk you through why, and whether you might have a holding like this in your own book."* — Ravi

## Required script frontmatter

```yaml
ip: open-books
mode: "A_own | C_viewer_submission"
host: "ravi"
portfolio_revealed:
  - { holding: "Endowment policy (2007)", weight_pct: 8, host_judgment: "kept paying, should've stopped" }
  - { holding: "...", weight_pct: ..., host_judgment: "..." }
calibration_takeaway: "what this portfolio shows the viewer about 'normal'"
disclaimer_caption: "These are my own holdings. Not advice — calibration only."
```

## Compliance / regulatory notes

- SEBI: hosts can share their own holdings; cannot recommend specific stocks
- Caption disclaimer mandatory
- For viewer-submitted (Mode C): anonymize completely
- Company or brand mention: never; the portfolio is personal, not a company surface
