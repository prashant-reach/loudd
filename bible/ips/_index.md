# IP / Series Index

Each IP is a recurring content franchise. The Manager agent picks IPs when planning the daily schedule based on host availability, recent cadence, and topical relevance.

## Active IPs

| IP file | Owner host(s) | Cadence | Mode | Purpose |
|---|---|---|---|---|
| `am-i-doing-okay.md` | All three (rotating) | 2–3 per week | Flagship | The channel's emotional center — validate worry, walk through the check, settle the viewer |
| `should-i-worry-about-this.md` | Neel (primary) | Weekly | Flagship | One product/policy/news item per post — calm decomposition |
| `open-books.md` | All three (rotating) | Bi-weekly | Flagship | Portfolio reviews as calibration, not flex |
| `what-that-headline-means.md` | Ravi (primary) | Weekly + same-day | Flagship | News decoded with 20-year perspective; the trust-gravity IP |
| `india-money-basics.md` | Neel (primary), Ravi | 1–2 per week | Flagship | The unglamorous India-specific basics — PF, NPS, gratuity, ELSS, ITR flow |
| `still-figuring-out.md` | All three (rotating) | Weekly | Recurring (essential) | Vulnerability IP — host shares ongoing uncertainty or a mistake. Keeps the channel honest. |
| `money-if.md` | All three (host matches the stage) | 1–2 per week | Series (`seriesKey: money-if`) | Templated life-stage series — "how to think about money if ___" (salary band, married, kid, between jobs). Viewer self-selects and forwards. |
| `portfolio-review-90s.md` | All three (rotating) | Weekly | Series / playbook (extends `open-books`) | The 90-second review — one portfolio, three calm reactions (good to go / one check / leave alone). Saveable + sendable. |
| `de-influencing.md` | Neel (primary), Ravi, Maya | Weekly | Recurring | Calm side-by-side comparisons (₹0 vs ₹50k EMI; rent vs buy). No winner picked — the viewer sees their own situation. |
| `react-to-the-feed.md` | Ravi (primary), Maya | ≤1 per week | Recurring | Calmly react to a viral finance claim to de-escalate, never to dunk. Grant the fair part, put the scary part back in proportion. |

## Cadence math

Daily cadence = 7 posts/week. Distributed roughly:

- 2–3 **Am I Doing Okay** posts (one per host)
- 1 **Should I Worry About This** (Neel)
- 1 **What That Headline Means** (Ravi)
- 1 **India Money Basics** (Neel or Ravi)
- 0–1 **Open Books** (alternates weeks)
- 1 **Still Figuring Out** (rotating; never skipped — structurally essential for keeping hosts honest)

The Manager agent enforces this distribution and flags weeks that skip Still Figuring Out (the authenticity layer is at risk if missed).

## Content lanes (the deliberate mix — not a news feed)

Topics are generated as a deliberate mix of lanes, not all news. The Researcher tags every candidate with a `contentType` and aims for roughly: ~25% news, ~30% evergreen, ~25% series, ~10% seasonal, ~10% cultural. The IPs map onto those lanes:

- **news** — a live signal/headline routed through any flagship IP (usually `what-that-headline-means`, `should-i-worry-about-this`, or `react-to-the-feed`).
- **evergreen** — the backbone worries: `am-i-doing-okay`, `india-money-basics`, `de-influencing`, most `still-figuring-out`.
- **series** — the repeatable franchises a viewer self-selects into and forwards: `money-if`, `portfolio-review-90s`. Each post is one installment (set `seriesKey` + a recognisable `seriesPart`).
- **seasonal** — calendar-anchored (FY-end/tax Jan–Mar, appraisal season, Diwali, Budget), usually via `india-money-basics` or `what-that-headline-means`.
- **cultural** — Indian money culture / family / comparison, via `am-i-doing-okay`.

A single IP can serve more than one lane (e.g. `am-i-doing-okay` is mostly evergreen but can carry a cultural or seasonal post). The lane is about *why this post earns a slot*; the IP is about *which show it airs on*.

## Why the IP set is structured this way

- **Reassurance is the channel's primary product** — *Am I Doing Okay* runs most often
- **Trust-gravity comes from calm decoding** of scary news — *Should I Worry / What That Headline Means*
- **Calibration matters more than prescription** — *Open Books* gives viewers comparison points without telling them what to do
- **India-specific depth is the moat** — *India Money Basics* serves the search-for-help viewer
- **Vulnerability IP keeps the hosts from drifting into guru-mode** — *Still Figuring Out*

## Quarterly review

Manager reviews IP performance every 90 days. IPs under-performing (saves < 60% of channel median) get retired or reframed. Breakout posts get cadence increased.

## How to add a new IP

1. Write `bible/ips/{slug}.md` using the structure of any existing IP file
2. Add to this index
3. Manager picks it up on next planning run

The filename (minus `.md`) is the IP slug. Any file starting with `_` (like this index) is never offered as a selectable IP, so prefix a file with `_` to park it without deleting it.

## Things this catalogue is NOT

- We don't have an IP that critiques other creators (off-tone)
- We don't have an IP that promises outcomes ("how to make ₹X")
- We don't have an IP that does pure stock analysis
- We don't have an IP that gives prescriptive financial advice
- We don't have an IP that promotes the channel's brand or any company behind it
- We don't do two-host / paired content. Every post is fronted by a SINGLE host.

If a content idea doesn't fit any of these IPs, write it as a one-off — but if one-offs become a pattern, propose a new IP file.
