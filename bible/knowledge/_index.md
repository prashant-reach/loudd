# Knowledge Pack: Indian Personal Finance

> **This is the demo channel's domain pack.** It holds the facts the Quiet Money agents check scripts against (Indian tax, schemes, instruments, regulation). If you run Loudd for a different niche, replace the files in this folder with your own reference material (for example nutrition guidelines, local law, product specs) and keep this index describing them. No code reads these files by name. A few bible files link to them (for example `competitors.md` and `ips/india-money-basics.md`), so update those links if you rename anything.

> Reference material the agents use when generating finance content. **Not** a content source — this is fact-check ground truth. The Scriptwriter agent references it when claims need verification; the Linter flags claims that contradict it.

**Status**: Filled iteratively as content needs surface specific facts.

---

## Structure

| File | Content |
|---|---|
| `tax.md` | Tax slabs, regimes, deductions, capital gains, special cases (ESOPs, NRI, HUF, freelance) |
| `rbi-monetary.md` | Repo rate history, monetary policy framework, currency interventions |
| `schemes.md` | PPF, NPS, EPF, ELSS, NSC, Sukanya Samriddhi, SCSS, Sovereign Gold Bonds |
| `regulations.md` | SEBI rules for advisors/creators, RBI fintech rules, content compliance |
| `instruments.md` | Mutual fund types, ETFs, AIFs, ULIPs (the structures we decompose), bonds, FDs |
| `myths.md` | Common Indian finance myths and the correct positions |
| `glossary.md` | Term definitions (CAGR vs absolute, XIRR, alpha, beta, expense ratio, etc.) |

## How agents use this

- **Scriptwriter**: when a script makes a factual claim, the agent consults the primer. If the primer is silent, the agent flags the claim for human verification.
- **Linter**: cross-references numerical claims (tax rates, fund expense ratios, scheme returns) against the primer. Inconsistencies block the script.
- **Manager**: when planning a What That Headline Means post, references `rbi-monetary.md` and `regulations.md` for current state.
- **Researcher** (optional): updates the primer with current data via news ingestion (e.g., when RBI changes the repo rate, the primer is updated).

## Filling rule

Don't try to fill the primer comprehensively upfront. Fill iteratively:

1. When generating a script needs a fact, the Scriptwriter checks the primer.
2. If the primer is silent, the script is flagged "needs-fact-check" and routed for human research.
3. The researched fact is added to the primer.
4. Next time, the primer covers it.

Over 6-8 weeks of daily content, the primer becomes naturally comprehensive for the topics the channel actually covers — not pre-filled with content we'll never use.

## Update cadence

- **News-driven facts** (rates, tax rules, scheme changes) — updated as news happens by the Researcher agent
- **Stable facts** (glossary, structural rules) — reviewed quarterly
- **Myths file** — added to whenever we encounter a viral myth we want to debunk in content
