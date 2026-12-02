# Getting started

This guide takes you from a fresh clone to a generated script bundle, first on the command line and then in the web app.

## 1. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20 or newer | 22 recommended |
| pnpm | 9 | `corepack enable` installs the version pinned in `package.json` |
| An LLM credential | | An [Anthropic API key](https://console.anthropic.com), or an Amazon Bedrock API key with Claude models enabled |
| Docker | optional | Only for the local Postgres or the container image |

## 2. Install

```bash
git clone https://github.com/prashant-reach/loudd.git
cd loudd
pnpm install
cp .env.example .env.local
```

Open `.env.local` and set `ANTHROPIC_API_KEY` (or `AWS_BEARER_TOKEN_BEDROCK` plus `BEDROCK_REGION`). Leave everything else blank for now.

Check the install without spending anything:

```bash
pnpm test
```

This runs the linter smoke test (7 cases covering AI tells, CTAs, preachy openers, structure and length) and validates the bible: channel config, host files, IPs and formats.

## 3. Generate a bundle from the CLI

```bash
pnpm cli:generate -- \
  --topic "Should I worry that my SIP returns have been flat for 18 months?" \
  --host neel \
  --ip should-i-worry-about-this \
  --format handwritten-screen-share \
  --mode narrative
```

Run `pnpm cli:generate -- --help` to list the hosts, IPs and formats in your bible.

A bundle takes one to three minutes. You will see each step as it runs: the first draft, any linter-driven rewrites, the critics, any critic-driven rewrite, then the brief and captions in parallel. The output lands in `generated/<timestamp>_<host>_<ip>/`:

| File | Contents |
|---|---|
| `script.md` | Cover text, hook, timed beats, on-screen text, save beat, closing line |
| `editor-brief.md` | Shot list, B-roll, cuts, subtitle style, music vibe, references |
| `caption.md` | Three caption variants, hashtags, disclaimer |
| `critique.md` | Both critics' verdicts and notes |
| `linter.md` | Any remaining warnings |
| `bundle.json` | Everything above in one machine-readable file |

**Modes.** `punch` is 15-22 seconds with a single anchor (35-65 words). `narrative` is 30-42 seconds for a story or a short framework (75-130 words). Anything longer is rejected by design.

## 4. Run the web app

```bash
pnpm dev
```

Open <http://localhost:3000>. With no database and no Supabase configured, the app runs without login and stores everything under `generated/`.

A typical day in the app:

1. **Inbox.** Click *Research* to have the Researcher propose topics. Approve the ones you like.
2. **Studio.** Open an approved topic (it pre-fills host, IP, format and mode) and generate.
3. **Brief.** Each bundle gets a `/brief/<id>` page. Send that link to your video editor. They can read the shot list, attach the cut and mark it ready without an account.
4. **Bibles.** When a script misses, fix the rule in the bible (in the browser at `/bibles`) rather than patching the script. Every later run picks it up.

## 5. Add a database (recommended)

Disk mode is fine for trying things out. A database adds topic history (so the Curator can avoid repeats), post scheduling, research signals, performance data and Manager chat threads.

```bash
docker compose up -d db
echo 'DATABASE_URL=postgres://loudd:loudd@localhost:54329/loudd' >> .env.local
pnpm db:migrate
```

Any Postgres 14+ works, including Supabase, Neon or RDS. Migrations live in `src/db/migrations/`. The second one enables row-level security on every table so a Supabase anon key cannot read your data.

## 6. Add research sources (optional)

The Researcher works with nothing configured: it falls back to evergreen topics from your IPs and channel lanes. Real signals make it much better:

- **Reddit** (free, official API): create a "script" app at <https://www.reddit.com/prefs/apps> and set `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET`.
- **YouTube** (free quota): enable YouTube Data API v3 in Google Cloud and set `YOUTUBE_API_KEY`. Comments on beginner videos are the richest source of real audience worries.
- **RSS and Google Trends** need no keys. Configure feeds and keywords in `bible/channel.md`.

Ingest signals with `POST /api/cron/research-ingest` (or let the daily cron do it), then run the Researcher from the Inbox. A separate [scraper worker](../scraper-worker/README.md) can collect signals on its own schedule.

## Next steps

- [Make it your channel](customizing.md)
- [Deploy it for your team](deployment.md)
- [Understand how the pieces fit](architecture.md)
