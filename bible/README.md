# The Bible

The `bible/` folder is the knowledge base every Loudd agent reads at runtime. Scripts, captions, carousels, editor briefs and critic reviews are all generated against the rules in these markdown files. Change a file and the next run behaves differently; no code change or redeploy of prompts is needed.

This repo ships a complete bible for a **fictional demo channel, Quiet Money** (`@quietmoney.demo`): calm personal finance for young salaried Indians, fronted by three invented hosts, Maya, Ravi and Neel. It exists so the pipeline runs out of the box and so you can see what a finished bible looks like. Nothing in it describes a real person or channel.

---

## Folder map

```
bible/
  channel.md              Who the channel is. Frontmatter is parsed into config (required).
  voice.md                How the channel sounds: identity, hooks, structure, closings, tests.
  anti-patterns.md        What scripts must never do (brand pushes, CTAs, preachy hooks, structure).
  anti-ai-tells.md        How AI writing sounds and how a human sounds instead. Niche-independent.
  platform-notes.md       Reels mechanics: retention marks, length policy, cover frames, hashtags.
  competitors.md          The competitive landscape as archetypes, plus the "stay in lane" test.

  hosts/
    _questionnaire.md     The form each host fills once. Not a host (underscore prefix).
    maya.md               Demo host: 27, early-career money. Position left.
    ravi.md               Demo host: 46, long view, news without panic. Position right.
    neel.md               Demo host: 34, CA turned teacher, tax and plumbing. Position center.

  formats/
    _index.md             Format catalogue and picking rules.
    screen-share-with-face.md, handwritten-screen-share.md, talking-head-solo.md,
    walk-and-talk.md, reaction-duet.md, carousel.md

  ips/
    _index.md             IP (series) catalogue, owners, cadence, content lanes.
    am-i-doing-okay.md    Flagship. Plus: should-i-worry-about-this, what-that-headline-means,
                          india-money-basics, open-books, portfolio-review-90s, still-figuring-out,
                          money-if, de-influencing, react-to-the-feed

  critics/
    insta-expert.md       System prompt for the platform-mechanics critic.
    anxious-viewer.md     System prompt for the audience-proxy critic ("did I leave calmer?").

  knowledge/              The demo's domain pack: Indian tax, schemes, instruments, regulation,
                          myths, glossary. Fact-check ground truth. Swap it for your niche.
```

---

## Which agents read what

| Agent | Reads |
|---|---|
| **Researcher** | `channel.md` (research sources and lanes), every `hosts/*.md`, `ips/_index.md`, `formats/_index.md`, `voice.md`, `competitors.md` |
| **Scriptwriter** | `voice.md`, `anti-patterns.md`, `anti-ai-tells.md`, `platform-notes.md`, `competitors.md`, plus the assigned `hosts/{slug}.md`, `ips/{slug}.md` and `formats/{slug}.md` |
| **Linter** | Enforces the rules written in `anti-patterns.md` and `anti-ai-tells.md` (implemented as code in `src/agents/linter.ts`), plus one hard-fail rule per entry in `channel.md` → `brand_terms` |
| **InstaExpert critic** | `critics/insta-expert.md` as its system prompt, plus the script's host file |
| **AnxiousViewer critic** | `critics/anxious-viewer.md` as its system prompt, plus the script's host file |
| **Caption writer** | `voice.md`, `platform-notes.md`, and `channel.md` (hashtags, disclaimer) |
| **Editor brief** | `formats/{slug}.md`, `platform-notes.md` |
| **Carousel** | `formats/carousel.md`, `voice.md` |
| **A/B variants, X threads** | `voice.md` (and `anti-ai-tells.md` for variants) |
| **Analyst** | `platform-notes.md`, `voice.md`; proposes edits based on performance data |
| **Manager chat** | Can list and read any file in `bible/` on demand, including `knowledge/` |

Every agent's system prompt also starts with a one-line channel identity built from `channel.md` and the host roster.

---

## Frontmatter contracts

Two kinds of file carry YAML frontmatter that the code parses and validates. Run `pnpm check:bible` after editing either; it fails fast with a clear message if something is wrong.

### `channel.md`

| Key | Type | What it does |
|---|---|---|
| `name` | string (required) | Channel name used in prompts and the UI |
| `handle` | string | Social handle, e.g. `"@quietmoney.demo"` |
| `tagline` | string | One-line identity |
| `platform` | string | e.g. `Instagram Reels` |
| `niche` | string (required) | e.g. `personal finance` |
| `audience` | string (required) | Who the channel is for, in one or two sentences |
| `region` | string | Free text, e.g. `India` |
| `geo` | 2-letter ISO code | Used for Google Trends and YouTube `regionCode` |
| `language` | string | Script language guidance |
| `currency` | string | e.g. `INR` |
| `disclaimer` | string or null | Caption disclaimer the Caption writer adds when the IP calls for one |
| `hashtags` | `{ broad, niche, branded }` lists | Caption hashtag pools |
| `brand_terms` | list | Words the linter blocks in script bodies (allowed only in a tagged `brand_drop` post) |
| `research.lanes` | map of slug → description | Topic lanes the Researcher must cover each batch |
| `research.max_news_per_batch` | integer | Cap on news-driven topics per batch |
| `research.youtube` | `trending_queries`, `beginner_queries` | YouTube search seeds |
| `research.reddit.subreddits` | list of `{ name, sort, limit }` | Subreddits to scan |
| `research.rss` | list of `{ name, url }` | News feeds to scan |
| `research.trends_keywords` | list | Google Trends seeds |

The markdown body below the frontmatter is free prose about the channel, for humans and for the Manager chat (which can read any bible file).

### `hosts/{slug}.md`

Every non-underscore file in `hosts/` is one host. It must start with:

```yaml
---
name: Maya                 # display name
slug: maya                 # must equal the filename (maya.md)
tagline: The friend who just figured this out for herself
position: left             # left | right | center: where the face sits in cover frames
color: "#E8833A"           # 6-digit hex: subtitle and carousel colour for this host
---
```

The body is the persona page. The demo hosts follow one structure that works well: one-line summary, snapshot, defining texture, energy, core point of view, what only this host can do, what they should not host, voice texture, how they validate worry, scar tissue, real anchors, hard "do not put in their mouth" rules, banned moves, output share, relationship to the other hosts, default format, sample hooks, and the raw questionnaire answers at the bottom. The Researcher uses the "what only X can do" and "should NOT host" sections to assign topics, so keep them specific.

---

## The underscore rule

Any file or folder whose name starts with `_` is never offered as a selectable item:

- `ips/_index.md` is a catalogue, not an IP. Only `ips/*.md` files without a leading `_` appear as IPs.
- `formats/_index.md` likewise for formats.
- `hosts/_questionnaire.md` is never loaded as a host.

Use this to park a draft IP or format without deleting it: rename `ips/my-idea.md` to `ips/_my-idea.md`.

---

## Adapting the bible to your own channel

1. **`channel.md`**: rewrite the frontmatter (name, handle, audience, region, geo, hashtags, brand terms, research sources) and the prose body.
2. **Hosts**: delete `maya.md`, `ravi.md`, `neel.md`. Have each real host fill `hosts/_questionnaire.md`, then write `hosts/{slug}.md` with the frontmatter above. One host is fine; the roster is read from the folder.
3. **`voice.md` and `anti-patterns.md`**: rewrite for your niche and tone. The structure (identity, the feeling the viewer should leave with, hook patterns, structure with time marks, banned closings, line-level rules) transfers to most niches.
4. **`anti-ai-tells.md`**: keep it. It is niche-independent and does most of the quality work. Swap the finance examples for your own if you like.
5. **`platform-notes.md`**: keep the mechanics if you are on Reels; adjust for other platforms.
6. **`competitors.md`**: describe your niche's archetypes and your lane. Archetypes age better than named accounts.
7. **IPs and formats**: keep the ones that fit, delete or underscore-prefix the rest, and write new ones using any existing file as a template. Update the two `_index.md` catalogues and the host names in them.
8. **Critics**: rewrite `critics/anxious-viewer.md` as a composite of *your* viewer. `critics/insta-expert.md` is mostly platform knowledge and can stay.
9. **`knowledge/`**: replace with your niche's fact base and update `knowledge/_index.md`.
10. Run `pnpm check:bible`.

---

## Editing and versioning

- **In the web app**: the Bibles page lists and edits every file here. Each save is snapshotted to edit history when a database is connected.
- **Persona questionnaire page**: fills a host's answers and appends a "Refined from questionnaire" section to that host's file.
- **Analyst proposals**: the Analyst agent drafts edits (mostly to `platform-notes.md`) from performance data. They need human approval.
- **By hand**: these are plain markdown files. Edit them in your editor and commit.

## Writing style for bible files

Scripts imitate what they read. Keep bible prose plain and concrete, prefer real numbers and specific moments in examples, and keep example script lines free of the tells listed in `anti-ai-tells.md` (em dashes, "essentially", invented friends).
