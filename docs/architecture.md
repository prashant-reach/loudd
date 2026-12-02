# Architecture

Loudd is a Next.js 15 app (UI and API in one), a set of TypeScript agents that call Claude, a folder of markdown "bibles" the agents read at runtime, an optional Postgres database, and an optional Python worker that collects research signals.

```
┌──────────────────────── Next.js app ────────────────────────┐
│  pages (src/app)          API routes (src/app/api)          │
│        │                          │                         │
│        └────────────┬─────────────┘                         │
│                     ▼                                       │
│              agents (src/agents) ──── LLM client ───────────┼──▶ Anthropic API / Bedrock
│                     │                                       │
│        reads ───────┤                                       │
│                     ▼                                       │
│          bible/ (markdown, frontmatter)                     │
│                     │                                       │
│   persistence (src/lib/persistence) ── Drizzle ─────────────┼──▶ Postgres (optional)
│                     └── disk fallback ──────────────────────┼──▶ generated/
└─────────────────────────────────────────────────────────────┘
          ▲                                     ▲
  Vercel Cron / any cron                scraper-worker (Python, optional)
  hits /api/cron/*                      writes research_signals
```

## Agents

Every agent is a function in `src/agents/` that builds a system prompt from bible files and calls the model through `src/agents/shared/client.ts`. Structured outputs use forced tool calls with a JSON schema, so the result is always parseable.

| Agent | File | Model | Reads | Produces |
|---|---|---|---|---|
| Researcher | `researcher.ts` | light | channel, hosts, IPs, formats, competitors, signals, past topics | topic candidates |
| Curator | `researcher.ts` (`curateTopics`) | heavy | candidates, coverage map, approve/reject history | ranked, de-duplicated shortlist |
| Scriptwriter | `scriptwriter.ts` | heavy | voice, anti-AI tells, anti-patterns, host, IP, format, platform notes, competitors | `ScriptOutput` |
| Linter | `linter.ts` | none (deterministic) | the script, channel brand terms | hard fails and soft warnings |
| Platform critic | `critics/insta-expert.ts` | light | critic bible, platform notes | ship / revise / kill + notes |
| Audience critic | `critics/anxious-viewer.ts` | light | critic bible, voice | ship / revise / kill + notes |
| Editor brief | `editor-brief.ts` | light | format, platform notes | shot list, B-roll, cuts, music |
| Caption writer | `caption-writer.ts` | light | voice, platform notes, channel hashtags + disclaimer | 3 variants, hashtags |
| Carousel / X thread | `carousel.ts`, `x-thread.ts` | light | voice, format | companion posts |
| Manager chat | `manager-chat.ts` | light | any bible file on demand (tool use), recent scripts | conversational answers |
| Analyst | `analyst.ts` | light | performance snapshots, bibles | suggested bible edits with confidence |
| A/B variant | `ab-variant.ts` | heavy | base bundle, hypothesis | variant script |
| Research ingester | `research-ingester.ts` | none | Reddit, YouTube, RSS, Google Trends | `research_signals` rows |
| Competitor monitor | `competitor-monitor.ts` | none | YouTube watchlist from channel.md | breakout posts |

"Heavy" is `MODEL_HEAVY` (default `claude-opus-5-5`); "light" is `MODEL_LIGHT` (default `claude-sonnet-5-5`).

## The generation pipeline

`src/agents/manager.ts` (`runPipeline`) orchestrates one bundle:

1. **Draft.** The Scriptwriter writes v1.
2. **Lint loop.** If the linter finds hard fails, their exact rule names and matches go back to the Scriptwriter as notes. Up to 2 rewrites.
3. **Critics.** Both critics review the linter-clean script in parallel.
4. **Critic loop.** If either says revise or kill, their notes go back for 1 more rewrite, then the script is re-linted and re-critiqued.
5. **Finish.** Editor brief and captions are generated in parallel. `ready_for_human_review` is true only if the linter passes and both critics ship.

The linter is deliberately deterministic. It is cheap, it never drifts, and it catches the tells that models keep producing even when told not to (em dashes being the loudest). The critics handle what regexes cannot: whether it is actually good.

## The researcher

Topic generation is the part that most affects channel quality, so it does more than one prompt:

1. **Signals.** Recent rows from `research_signals` (Reddit threads with upvote counts, YouTube comments, trending videos, RSS headlines, search trends), grouped into an intelligence brief by what each is good for.
2. **Coverage map.** Every topic already in the system, reduced to subjects and saturated themes, so the model is told what not to repeat.
3. **Calibration.** Recently approved and rejected titles, so it learns your taste.
4. **Generation.** About twice as many candidates as needed, across content lanes (news, evergreen, series, seasonal, cultural, plus your `research.lanes`).
5. **Lexical pre-filter.** Drops near-duplicates by word overlap before spending a model call on them.
6. **Curator.** A second model call scores each survivor on novelty, insight, workability, value-add and impact, and flags subject-level duplicates.
7. **Balanced selection.** A deterministic pass caps topics per host and news topics per batch (`research.max_news_per_batch`), relaxing the caps only as far as needed.

Every curation decision is stored in `cron_runs` (route `researcher-curation`) so you can audit why a topic was dropped.

## How the bible is read

- `src/config/channel.ts` parses `bible/channel.md` and `bible/hosts/*.md` frontmatter with zod. Invalid config fails loudly with the field that is wrong.
- `src/agents/shared/bible-loader.ts` reads the markdown bodies.
- In development, files are re-read on every call, so edits apply immediately. In production builds the parsed channel and hosts are cached per process.
- On Vercel, `next.config.js` bundles `bible/**` into every function. In Docker the folder is copied into the image and can be mounted over.
- The in-app editor (`/bibles`) writes back to the files and records each change in `bible_history` when a database is present. On read-only hosts such as Vercel, edit the bible in git instead.

## Data model

Postgres via Drizzle (`src/db/schema.ts`). Without `DATABASE_URL`, `src/lib/persistence/*` falls back to JSON on disk where it makes sense, and features that need a database (scheduling, signals, analytics) show as unavailable.

| Table | Holds |
|---|---|
| `topics` | Inbox candidates and manual topics, with status, scores, sources and series info |
| `scripts` | Generated scripts with their input (host, IP, format, mode) |
| `critiques` | Critic verdicts per script |
| `editor_briefs`, `captions` | Brief and caption output per script |
| `posts` | Editor handoff state: video attached, cut approved, scheduled, published |
| `performance_snapshots` | Instagram insights over time |
| `ab_variants` | Variants and their hypotheses |
| `research_signals` | Ingested signals, with a consumed flag so each is used once |
| `bible_history` | Every in-app bible edit |
| `manager_messages` | Manager chat threads |
| `cron_runs` | Scheduled job runs and curation audits |

Hosts are stored as plain text slugs, so adding or renaming a host never needs a migration.

## Scheduled jobs

`vercel.json` defines the default schedule (UTC). Each route checks `Authorization: Bearer $CRON_SECRET`.

| Route | Default schedule | Does |
|---|---|---|
| `/api/cron/research-ingest` | daily 03:00 | Pulls fresh signals |
| `/api/cron/researcher` | daily 04:30 | Fills the Inbox with candidates |
| `/api/cron/analyst-weekly` | Mondays 05:00 | Analyst report from performance data |
| `/api/cron/competitor-monitor` | not scheduled | Breakouts from your YouTube watchlist |
| `/api/cron/scheduled-publisher` | not scheduled | Publishes posts whose scheduled time has passed |

Off Vercel, call the same routes from any scheduler (see [deployment](deployment.md#scheduled-jobs-off-vercel)).
