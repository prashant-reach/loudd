<h1 align="center">Loudd</h1>

<p align="center">
  <b>An open-source AI content studio for short-form video channels.</b><br>
  It researches what your audience is worried about, writes scripts in each host's own voice,<br>
  has critics tear them apart, and hands your editor a shot-by-shot brief with captions ready to post.
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <a href="https://github.com/prashant-reach/loudd/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/prashant-reach/loudd/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-black">
  <img alt="Claude" src="https://img.shields.io/badge/LLM-Claude%20(Anthropic%20or%20Bedrock)-d97757">
</p>

---

Most "AI content tools" produce the same flat, obviously-generated copy. Loudd was built and run for a real daily Instagram Reels channel, and almost all of its value is in the parts that fight that: a **bible** of voice rules every agent reads at runtime, a **65+ rule linter** that rejects AI tells before a human ever sees them, two **critic agents** that send scripts back for rewrites, and a **researcher** that mines real audience questions (Reddit threads, YouTube comments, search trends) instead of inventing topics.

The code is the plumbing. **The bible is the brain**, and it is plain markdown you can edit in the app or in your editor.

## What it does

```
            research signals                     your team
   Reddit · YouTube · RSS · Trends · (opt-in IG/X)     │
                     │                                 ▼
                     ▼                          ┌─────────────┐
              ┌────────────┐   candidates      │ Topic Inbox  │  approve / reject
              │ Researcher │ ───────────────▶  │   (web UI)   │
              │ + Curator  │                   └──────┬──────┘
              └────────────┘                          │ approved topic
                                                      ▼
   ┌───────────────────────────────── Pipeline ─────────────────────────────────┐
   │  Scriptwriter ──▶ Linter (65+ rules) ──▶ Critics: platform expert +        │
   │       ▲              │ hard fail              audience proxy               │
   │       └──── revise ◀─┘◀──────────── revise / kill ◀───┘                    │
   │                                         │ ship                             │
   │                         ┌───────────────┴───────────────┐                  │
   │                         ▼                               ▼                  │
   │                  Editor brief                   Captions + hashtags        │
   │            (shots, B-roll, cuts, music)          (3 variants + disclaimer) │
   └─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
          shareable /brief/[id] page for your video editor → publish (IG Graph API)
                                      │
                                      ▼
          Analyst: real performance → suggested bible edits → better next scripts
```

- **Researcher + Curator.** Generates topic candidates from live signals and evergreen lanes, de-duplicates by subject against everything you have already covered, scores novelty and impact, and balances the batch across hosts and lanes.
- **Scriptwriter.** Writes a 15-22s ("punch") or 30-42s ("narrative") script in the assigned host's voice, IP (recurring series) and format, with a cover frame, hook, timed beats, on-screen text, a save moment and a closing line.
- **Linter.** Deterministic, no API key needed. Blocks em dashes, hedge words, essay wrap-ups, self-help closes, engagement bait, CTAs, jargon, weak covers, wrong length and your own brand terms. Hard fails go straight back to the Scriptwriter.
- **Critics.** A platform-mechanics expert and an audience proxy ("did I leave calmer?") review every linter-clean draft and can force a rewrite.
- **Editor brief + captions.** A structured shot list, B-roll, cuts, subtitle style and music vibe for your editor, plus three caption variants, hashtags and a disclaimer.
- **Companions.** Carousel and X/Twitter thread versions of any script.
- **Manager chat.** An editorial assistant that reads the live bible and your recent scripts.
- **Analyst + A/B variants.** Turn real Instagram performance into concrete bible edits, and generate variants against a hypothesis.

## Quick start

You need **Node 20+**, **pnpm**, and an **Anthropic API key** (or Amazon Bedrock access).

```bash
git clone https://github.com/prashant-reach/loudd.git
cd loudd
pnpm install
cp .env.example .env.local      # then set ANTHROPIC_API_KEY
pnpm test                       # linter smoke test + bible check, no key needed
```

Generate your first bundle from the command line:

```bash
pnpm cli:generate -- \
  --topic "Should I worry that my SIP returns have been flat for 18 months?" \
  --host neel \
  --ip should-i-worry-about-this \
  --format handwritten-screen-share \
  --mode narrative
```

The script, editor brief, captions, critiques and linter report land in `generated/`. Or run the web app:

```bash
pnpm dev     # http://localhost:3000
```

Without a database, everything is saved to disk. To use Postgres locally:

```bash
docker compose up -d db
echo 'DATABASE_URL=postgres://loudd:loudd@localhost:54329/loudd' >> .env.local
pnpm db:migrate
```

Full walkthrough: [docs/getting-started.md](docs/getting-started.md).

## Make it your channel

Loudd ships with **Quiet Money**, a fictional demo channel (calm personal finance for young salaried Indians, three hosts: Maya, Ravi and Neel) so everything runs out of the box. To make it yours:

1. Edit [`bible/channel.md`](bible/channel.md): name, handle, niche, audience, region, hashtags, disclaimer and research sources.
2. Replace `bible/hosts/*.md` with your hosts. One file per host; the filename is the host's slug. One host is fine.
3. Rewrite `voice.md`, `anti-patterns.md` and the `ips/` (recurring series) you want to run.
4. Run `pnpm check:bible`.

No code changes needed. Hosts, hashtags, research queries, subreddits, feeds and brand terms are all read from the bible at runtime. See [docs/customizing.md](docs/customizing.md).

## The web app

| Page | What it is for |
|---|---|
| `/` | Dashboard: counts, recent bundles, which integrations are live |
| `/inbox` | Topic Inbox: run the Researcher, approve or reject candidates, bulk actions |
| `/studio` | Generate a bundle from a topic (pre-filled from an approved inbox topic) |
| `/brief/[id]` | The editor handoff page. Share the link with your video editor; no login needed |
| `/briefs`, `/calendar` | All briefs, and what is scheduled when |
| `/bibles` | Browse and edit every bible file in the browser, with history |
| `/manager` | Manager chat, an assistant that reads the live bible |
| `/analytics`, `/ops` | Performance and scheduled-job health |

## Configuration at a glance

Only an LLM credential is required. Everything else switches a feature on and degrades gracefully when absent.

| Feature | Env vars | Without it |
|---|---|---|
| LLM | `ANTHROPIC_API_KEY` or `AWS_BEARER_TOKEN_BEDROCK` | required |
| Persistence | `DATABASE_URL` (any Postgres) | saved to `generated/` on disk |
| Team login | Supabase + `TEAM_EMAIL_DOMAINS` / `TEAM_EMAILS` | no login (dev only) |
| YouTube research | `YOUTUBE_API_KEY` | skipped (UI shows sample data) |
| Reddit research | `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | skipped |
| Instagram publishing | `IG_BUSINESS_ACCOUNT_ID`, `IG_LONG_LIVED_TOKEN` | publish is mocked |
| Scheduled jobs | `CRON_SECRET` | cron routes refuse in production |

Defaults are `claude-opus-5-5` for heavy generation and `claude-sonnet-5-5` for the rest; override with `MODEL_HEAVY` / `MODEL_LIGHT`. Every variable is documented in [docs/configuration.md](docs/configuration.md).

## Deploy

- **Vercel + Supabase** (what the original channel ran on): cron jobs are preconfigured in `vercel.json`.
- **Docker / any Node host:** `docker build -t loudd .` produces a standalone server.
- **Scraper worker (optional):** a small Python service that collects research signals on a schedule. Runs on Docker, Railway or a cron box. See [scraper-worker/README.md](scraper-worker/README.md).

Step by step, including auth and security checklist: [docs/deployment.md](docs/deployment.md).

## A note on scraping

The worker's Instagram and X/Twitter sources log in with a separate "burner" account. That breaks those platforms' Terms of Service and can get the account banned, so they are **off by default** and only run if you explicitly opt in with `I_ACCEPT_PLATFORM_TOS_RISK=1`. Reddit (official API), YouTube, RSS and Google Trends work without that.

## Documentation

| Doc | Contents |
|---|---|
| [Getting started](docs/getting-started.md) | Install, first bundle, web app, database |
| [Architecture](docs/architecture.md) | Agents, pipeline, data model, how the bible is read |
| [Customizing](docs/customizing.md) | Bible structure, frontmatter contracts, adapting to a new niche |
| [Configuration](docs/configuration.md) | Every environment variable |
| [Deployment](docs/deployment.md) | Vercel, Supabase auth, Docker, cron, security checklist |
| [API reference](docs/api.md) | HTTP routes |
| [Bible guide](bible/README.md) | What each bible file does and which agent reads it |
| [Scraper worker](scraper-worker/README.md) | Research signal collector |

## Project status

Loudd ran a real daily channel through 2026. The generation pipeline, researcher, linter, bibles, web app and database layer are production-tested. Publishing to Instagram, the analyst and A/B variants work but saw less real-world use. Some craft examples inside agent prompts still come from the personal-finance niche the tool was built for; they are labeled as examples and work fine for other niches, but PRs that move more of them into the bible are welcome.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Please report security problems privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
