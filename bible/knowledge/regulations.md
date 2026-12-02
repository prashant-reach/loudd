# Regulations — Compliance Reference

> Critical for keeping the channel out of regulatory trouble. Check the dates on rules below before relying on them; regulations change.
> When in doubt: don't ship the post. Flag for human review.

---

## SEBI — what we can and can't do

### What we CAN do (commentary)

- Share our own portfolio holdings (with disclaimer)
- Discuss market events, IPOs, macro
- Explain how a product works (decomposition)
- Compare products structurally (without recommending)
- Educate on tax, schemes, govt regulations
- Share lived experience (mistakes, wins, decisions)

### What we CANNOT do (advisory)

- Recommend specific stocks to BUY or SELL
- Give personalized financial advice ("you should invest in X")
- Imply guaranteed returns
- Run paid stock tips
- Operate as an Investment Adviser without SEBI Registered Investment Adviser (RIA) license

### Required disclosure (per SEBI 2017 circular + updates)

If holdings are disclosed:
- "These are my personal holdings. Not financial advice." — in caption, not in voice-over
- If discussing a specific product the host owns: disclose ownership

### Penalties for violation

- SEBI Investment Adviser Regulations 2013 fines: up to ₹25 lakh per offence
- Ban from securities market
- Personal liability of the host

### The channel's lane (SEBI-safe)

Our IPs are structured around education + commentary, never advice. Every IP bible includes a "no specific stock recommendations" anti-pattern. The Linter blocks language like "buy this stock" / "you should invest in" via the urgency-stop-investing and outcome-promise rules.

---

## IRDAI — insurance content

### What we CAN do

- Decompose insurance products structurally (ULIP fee structure, term plan vs endowment, riders)
- Compare structures (not specific products' premiums)
- Educate on policy terms, claim process
- Share personal claim experiences (with sensitivity)

### What we CANNOT do

- Imply guarantees on returns from insurance products
- Solicit insurance policies (this is licensed activity)
- Defame specific insurance companies (factual structural critique is okay; "company X is a scam" is not)

### "Should I Worry About This?" IP — IRDAI-safe pattern

Frame: "here's how this product works — these are the questions I'd ask." Never frame: "this product is bad / don't buy this."

---

## RBI — banking + payment content

### What we CAN do

- Explain RBI policy (rates, monetary policy, regulations)
- Discuss bank product structures (FD vs savings vs sweep)
- Discuss UPI, BNPL, credit card mechanics
- Comment on banking regulations

### What we CANNOT do

- Promote specific bank products as paid promotion without disclosure
- Promote unregulated crypto trading platforms
- Promote forex trading (illegal for Indian residents on margin)

---

## Crypto content — careful

### Status (as of 2026)

- Crypto is **not regulated** for spot trading in India (RBI has not banned it but has not endorsed)
- 30% tax on gains, no loss offset, 1% TDS on transfers > ₹10k (₹50k for individuals not in business)
- Foreign crypto exchanges have to register with FIU-IND
- VDA (Virtual Digital Asset) framework applies

### The channel's posture on crypto

- We can discuss crypto as **macro context** (how it relates to monetary policy, gold, etc.)
- We CANNOT recommend specific tokens
- We CANNOT recommend trading platforms
- We CANNOT make outcome promises about crypto
- We can share that we don't actively trade it ourselves (host preference)

---

## Sponsored content + disclosures

### When do we need to disclose?

Under Consumer Protection (E-Commerce) Rules, 2020 + ASCI Guidelines for Influencers:

- ANY exchange of value (cash, free product, equity, even a free trial) requires disclosure
- Disclosure must be:
  - In the caption
  - In the first 3 lines (above the "more" fold)
  - Tagged #ad or #sponsored (NOT just #paid or #collab — these are too vague per ASCI)
- For video: also a verbal mention within the first 3 seconds

### The channel's posture on sponsorship

The demo channel does no sponsored content. If we ever consider one, it goes through:
1. Editorial review against the brand bible (does it violate "not salesy")
2. Legal disclosure setup
3. Tagged `post_type: sponsored` in frontmatter
4. Capped at 1 per month max

---

## ESOP / equity content — special note

Discussing other people's ESOPs (or specific company comp): 
- Public companies — fine
- Private companies — be careful about disclosing specific ESOP grants without consent (NDA risk)
- Specific employee comp at specific companies — only if public info or with consent

---

## GST + other taxes — out of scope claim

For tax content beyond basic income tax / schemes:
- Get a CA review on any GST claims
- Don't make specific GST advice on camera
- Defer complex tax questions to "talk to a CA"

---

## Linter posture on compliance

The Linter currently blocks:
- Outcome promises ("I'm going to make you rich", "guaranteed X%")
- STOP-investing urgency
- "Buy this stock" recommendations (via the broader urgency rules)

The Linter does NOT yet catch:
- Subtle product recommendations (would need LLM-based check)
- Sponsored content without disclosure (would need frontmatter check)
- IRDAI-violating insurance language

**Manual review checklist for every published post**: see `bible/anti-patterns.md` Section G (Topical Landmines).
