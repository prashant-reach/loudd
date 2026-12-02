# Make it your channel

Everything that makes Loudd write like *your* channel lives in `bible/`. The code never names a channel, a host or a niche. This guide walks through replacing the demo channel (Quiet Money) with your own.

> **Rule of thumb:** when a script misses, fix the bible, not the script. The next run, and every run after it, gets better.

## The bible at a glance

```
bible/
  channel.md            who the channel is (frontmatter config + prose)
  voice.md              how every host sounds
  anti-patterns.md      what you never do (the linter enforces the mechanical ones)
  anti-ai-tells.md      what makes copy read as AI; niche-independent, keep it
  platform-notes.md     platform mechanics: covers, retention, hashtags, length
  competitors.md        the lane you are in and the archetypes you avoid
  hosts/
    _questionnaire.md   template a host fills in once (ignored as a host)
    <slug>.md           one file per host
  ips/                  recurring series ("intellectual properties")
    _index.md           catalogue and cadence
    <slug>.md           one file per IP
  formats/              how a video is shot (talking head, screen share, ...)
    _index.md
    <slug>.md
  critics/              the two reviewer personas
  knowledge/            reference facts for the niche (demo: Indian personal finance)
```

Files and folders starting with `_` are documentation, never offered as a selectable host, IP or format. Delete an IP or format file and it disappears from the app; add one and it appears.

See [bible/README.md](../bible/README.md) for which agent reads which file.

## Step 1: `channel.md`

The frontmatter is validated on load, so a typo fails loudly with the exact field. Fields:

| Key | Required | Example | Used by |
|---|---|---|---|
| `name` | yes | `Quiet Money` | every agent's identity line, UI, briefs |
| `handle` | | `"@quietmoney.demo"` | identity line, curator |
| `tagline` | | one sentence | scriptwriter's identity rule, UI |
| `platform` | | `Instagram Reels` | identity line |
| `niche` | yes | `personal finance` | identity line, dashboard |
| `audience` | yes | who they are and what they worry about | every agent |
| `region` | | `India` | identity line |
| `geo` | | `IN` | YouTube `regionCode`, Google Trends country |
| `language` | | `English, with the occasional natural Hindi phrase` | identity line |
| `currency` | | `INR` | |
| `disclaimer` | | `"Educational content, not ..."` | appended by the caption writer where needed |
| `hashtags.broad` / `.niche` / `.branded` | | lists | caption writer's hashtag mix |
| `brand_terms` | | `["quiet money"]` | linter hard-fails these in script bodies |
| `research.lanes` | | `key: description` map | researcher covers each lane per batch |
| `research.max_news_per_batch` | | `1` | caps news topics per batch |
| `research.youtube.trending_queries` | | list | trending-video search |
| `research.youtube.beginner_queries` | | list | videos whose comments are mined for real worries |
| `research.reddit.subreddits` | | `{ name, sort, limit, timeFilter? }` | Reddit ingest |
| `research.rss` | | `{ name, url }` | news ingest |
| `research.trends_keywords` | | list | Google Trends related queries |
| `research.relevance_keywords` | | list | filters daily trends to your niche (plus `trends_keywords`) |
| `research.competitors` | | `{ name, ytHandle, notes }` | competitor monitor watchlist |

The prose below the frontmatter is for humans and for the Manager chat. Use it to explain what the channel is and is not.

## Step 2: hosts

One markdown file per host in `bible/hosts/`. The filename is the slug (lowercase, digits, hyphens). Frontmatter:

```yaml
---
name: Maya
slug: maya            # must match the filename
tagline: The friend who just figured this out for herself
position: left        # left | right | center: where their face sits on the cover
color: "#E8833A"      # their accent color in the UI
---
```

The body is the host's persona, and it matters more than anything else in the bible. The Scriptwriter reads it for every script that host fronts, and the Researcher reads every host's file to decide **who has actually lived each topic**. Write it from real life, with:

- a short snapshot (age, life stage, work, money situation, in whatever detail they are comfortable sharing)
- their energy and how they talk: phrases they use, phrases they never would
- what only they can credibly host, and what they should never be assigned
- a few real stories or mistakes they are willing to tell on camera

`hosts/_questionnaire.md` is a ready-made interview; each host can also fill it in the app at `/persona/<slug>`, which appends the answers to their file.

One host is fine. With several, the Researcher spreads each batch across them.

## Step 3: voice, anti-patterns and IPs

- **`voice.md`** is the brand voice every host shares: register, pacing, what "good" sounds like, banned closings. Rewrite it fully for your channel.
- **`anti-patterns.md`** lists what you never do (salesy CTAs, urgency, preachiness, outcome promises). Many of these are also linter rules in `src/agents/linter.ts`.
- **`ips/`** are your recurring series. Each file says why the series exists, its shape (cold open, beats, landing), who owns it, cadence, and examples. Keep the ones that fit, delete the rest, add your own.
- **`formats/`** describe how a video is physically made. Most are niche-independent; keep what your team can shoot.
- **`critics/`** define the two reviewers. Keep the platform critic; rewrite the audience critic as *your* viewer.
- **`knowledge/`** is optional reference material the agents can draw on. Replace the finance pack with facts for your niche, or delete it.

Keep **`anti-ai-tells.md`**. It is the single biggest reason Loudd output does not read as AI, and none of it is niche-specific.

## Step 4: check and generate

```bash
pnpm check:bible
pnpm cli:generate -- --topic "a real question your audience asks" --host <slug> --ip <ip> --format <format> --mode punch
```

Read the output critically. When a line feels off, find the rule that should have prevented it and add it to the bible. Expect a few rounds; the original channel's bible went through dozens.

## Adapting to a different niche or language

Loudd was built for personal finance, and some craft examples inside agent prompts (for example how to translate jargon into plain words) still use finance terms. They are labeled as examples, and the model applies the idea to your niche. If you hit a prompt that pulls output toward finance, the fix is usually one sentence in your `voice.md` or `anti-patterns.md`; PRs that move more of these examples into the bible are welcome.

For a non-English channel, set `language` in `channel.md`, write the voice bible in that language (or in English describing the target language), and add language-specific linter rules if you have recurring tells. The linter's English regexes will simply not fire on other languages.

## Running several channels

Point each deployment at its own bible with `BIBLE_DIR` (for example `channels/quiet-money`) and its own database. One codebase, many channels.
