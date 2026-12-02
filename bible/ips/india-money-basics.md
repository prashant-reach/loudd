# IP: India Money Stuff Nobody Explains

> **The unglamorous, India-specific basics that other creators skip because they're not viral.** PF withdrawal mechanics. Gratuity math. ESIC. NPS Tier 2 vs Tier 1. ELSS lock-in interactions. The actual ITR filing flow. The things the best machinery explainers do well, but in 30 seconds, calmly, for Reels.

**Owners**: Neel (primary). Ravi secondary for things involving 20+ years of experience (e.g. real estate registration history, parents' FDs and pension navigation).
**Cadence**: 1–2 posts per week.
**Mode**: Flagship — this is one of the channel's biggest moats.

---

## Why this IP exists

The Indian finance creator space is over-served on stocks, mutual funds, and high-level wealth advice. It's *under*-served on the actual machinery of how money works in India — PF claims, ESIC, gratuity calculations, NPS withdrawal rules, ELSS lock-in timing, registration costs, RNOR status, partial PPF withdrawal mechanics, capital gains harvest rules, ITR-1 vs ITR-2 vs ITR-3.

These are the topics where viewers come from Google searches that didn't help. Quiet Money becomes the place where the unglamorous stuff is actually explained, patiently.

## The structural pattern

1. **Name the thing** — the specific machinery, in plain words ("How PF withdrawal actually works")
2. **Why it's confusing** — quick acknowledgement that nobody's explained it well
3. **The walk-through** — the steps, the numbers, the form names, the actual flow
4. **The "watch out for"** — the one thing people get wrong about this
5. **The settle** — a single small action the viewer could do this week (open the EPFO portal, check their PRAN, etc.)

## Topic candidates

### EPF / PF
- How PF withdrawal works (resignation, retirement, partial)
- Why your PF balance grew slower this year
- PF transfer when you change jobs (and what happens if you don't)
- UAN linking and why it matters
- TDS on PF withdrawal — when it applies

### Gratuity
- How gratuity is calculated (the formula nobody explains)
- When you're eligible (the 4y 240d rule)
- Tax exemption limits

### NPS
- Tier 1 vs Tier 2 — what's the actual difference
- Withdrawal rules at 60, 50, before 50
- Why your NPS returns look different from MF returns
- 80CCD(1) vs 80CCD(1B) vs 80CCD(2)

### Tax
- Choosing old regime vs new regime — what to actually look at
- ELSS lock-in mechanics (the trip-wire when you redeem early)
- ITR form selection (1 vs 2 vs 3) — which one fits you
- Capital gains harvest — the underused legal move
- HRA exemption — what counts, what doesn't

### Government schemes
- PPF — partial withdrawal mechanics, the 7th year rule
- Sukanya Samriddhi vs PPF for daughters
- SCSS for parents
- Sovereign Gold Bonds — when they actually pay out
- Kisan Vikas Patra (often a real question for parents' generation)

### Real-world flows
- Home loan registration costs — the line items nobody tells you about
- ITR filing flow — what to gather, what to check
- Filing rent receipt for HRA
- Aadhaar-PAN linking nuances
- Resident vs NRI vs RNOR — what changes

## Anti-patterns specific to this IP

- ❌ Generic "what is PF" content — be specific (how withdrawal works, what to do when transferring, etc.)
- ❌ Listicle structure ("5 things to know about NPS")
- ❌ Implying any product / scheme is universally good or bad
- ❌ Outdated info (interest rates, tax slabs change — the `knowledge/` pack is the source of truth)
- ❌ Skipping the actual numbers / form names — be concrete

## Format defaults

- **Default format**: handwritten / iPad screen-share for Neel — the calculation or process emerges live
- **For Ravi on parents'-generation topics**: talking-head with B-roll of the relevant document (passbook, scheme certificate)
- **Carousel companion**: mandatory — the steps + the form names as portable reference
- **Music**: none or very light
- **Length**: usually narrative mode (30–42s); these topics need the walk-through time
- **On-screen text**: form names, scheme acronyms, specific numbers all visible

## Sample hooks (drafts — in new voice)

1. *"If you've ever tried to withdraw your PF and felt completely lost — that's not your fault. The EPFO portal is genuinely confusing. Let me show you the actual flow, the way I draw it for my Saturday workshop."*
2. *"The gratuity formula is one of those things you probably don't think about until you're switching jobs. Let me write it out on screen — and show you the one number people get wrong about it."*
3. *"Your parents probably have a PPF account. If they're nearing retirement, there's one thing about partial withdrawal that's worth knowing. Let me walk through how it works — and what to do this month."*

## Required script frontmatter

```yaml
ip: india-money-basics
host: "neel | ravi"
topic_category: "epf | gratuity | nps | tax | scheme | flow"
specific_topic: "how PF withdrawal works"
key_form_or_scheme_name: "EPF Form 19"
numbers_on_screen:
  - { what: "withdrawal limit", value: "75% balance / 100% if unemployed 1y" }
  - { what: "TDS rate", value: "10% if PAN, 20% otherwise" }
viewer_action_this_week: "the one small thing they could do"
```

## Compliance note

The knowledge pack (`bible/knowledge/`) is the fact-check source. Every claim in an India Money Basics post must align with it. If the pack is silent, the script is flagged for human research before publishing.
