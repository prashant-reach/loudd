# Configuration reference

Loudd has two layers of configuration:

- **Who the channel is** lives in the bible: `bible/channel.md` and `bible/hosts/*.md`. See [customizing](customizing.md).
- **What the deployment can reach** lives in environment variables, documented here. Locally they go in `.env.local`; on a host, in its environment settings.

Only an LLM credential is required. Every other variable switches a feature on, and the app degrades gracefully without it.

## LLM

| Variable | Default | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | | Anthropic API key. The default provider. |
| `AWS_BEARER_TOKEN_BEDROCK` | | Amazon Bedrock API key (bearer token). `BEDROCK_API_KEY` is accepted as an alias. |
| `BEDROCK_REGION` | `us-east-1` | Bedrock region. Falls back to `AWS_REGION`. |
| `LLM_PROVIDER` | auto | `anthropic` or `bedrock`. Only needed when both credentials are set; otherwise whichever is present is used, preferring Anthropic. |
| `MODEL_HEAVY` | `claude-opus-5-5` | Scriptwriter, topic curator, A/B variants. |
| `MODEL_LIGHT` | `claude-sonnet-5-5` | Everything else (researcher, critics, brief, captions, analyst, manager chat). |

Model IDs are normalized to the active provider: a bare ID like `claude-opus-5-5` becomes the `us.anthropic.` inference-profile ID on Bedrock, and a profile ID is stripped back to the bare ID on the Anthropic API. If your Bedrock account uses different IDs, set the full ID explicitly. Temperature is dropped automatically for models that reject it.

`GET /api/health` shows the active provider and models. `GET /api/health?llm=<LLM_PROBE_TOKEN>` additionally makes one tiny real call to prove the credential works.

| Variable | Default | Description |
|---|---|---|
| `LLM_PROBE_TOKEN` | | Secret that enables the live probe above. Unset = probe disabled. |

## Channel

| Variable | Default | Description |
|---|---|---|
| `BIBLE_DIR` | `bible` | Folder (relative to the app root) holding `channel.md`, `hosts/`, `ips/` and the rest. Lets one checkout serve different channels from different deployments. |

## Database

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | | Postgres connection string. Unset = disk mode: bundles and topics are written to `generated/`, and database-only features (scheduling, signals, analytics, chat history, bible history) are unavailable. |

Run `pnpm db:migrate` after setting it. With Supabase, use the pooled connection string for serverless hosts.

## Auth

Auth is Supabase with Google sign-in. Without the two public Supabase variables there is no login at all.

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | | Supabase anon key (safe to expose; row-level security blocks it from every table). |
| `SUPABASE_SERVICE_ROLE_KEY` | | Service role key, for server-side admin calls. Never expose it. |
| `TEAM_EMAIL_DOMAINS` | | Comma-separated domains whose users may sign in, e.g. `yourstudio.com`. |
| `TEAM_EMAILS` | | Comma-separated exact addresses that may sign in, e.g. `alice@gmail.com`. |
| `NEXT_PUBLIC_GOOGLE_HD` | | Optional Google Workspace domain hint for the account picker. Cosmetic; enforcement is server-side. |
| `ALLOW_UNAUTHENTICATED` | | Set to `1` to let a **production** build run without Supabase. Development builds never need it. |

Rules:

- Auth on, allowlists both empty: **nobody** can sign in, and a warning is logged.
- Auth off, development (`pnpm dev`): open, single-user.
- Auth off, production build: every protected page and API returns `503` unless `ALLOW_UNAUTHENTICATED=1`. This stops a public deployment from handing strangers your LLM bill.

## Scheduled jobs

| Variable | Default | Description |
|---|---|---|
| `CRON_SECRET` | | Long random string. Cron routes require `Authorization: Bearer <CRON_SECRET>`. Vercel Cron sends it automatically. Unset in production = cron routes refuse every request. |

## Research sources

All official APIs. Each source is skipped cleanly when its keys are missing.

| Variable | Default | Description |
|---|---|---|
| `YOUTUBE_API_KEY` | | YouTube Data API v3 key. Enables trending videos, beginner-video comment mining and the competitor monitor. Free quota is 10,000 units a day; a daily ingest uses a few thousand. |
| `REDDIT_CLIENT_ID` | | Reddit "script" app client ID. |
| `REDDIT_CLIENT_SECRET` | | Reddit "script" app secret. |
| `REDDIT_USER_AGENT` | `web:loudd:v1.0 (by /u/your_username)` | Reddit requires a descriptive user agent naming your account. |

What to search for (YouTube queries, subreddits, RSS feeds, Trends keywords, country) is set per channel in `bible/channel.md`, not here.

## Publishing

| Variable | Default | Description |
|---|---|---|
| `IG_BUSINESS_ACCOUNT_ID` | | Instagram Business or Creator account ID (linked to a Facebook Page). |
| `IG_LONG_LIVED_TOKEN` | | Long-lived Graph API token with `instagram_content_publish` and `instagram_manage_insights`. |

Without both, `/api/publish` returns a mock result and analytics has no live data.

## Scraper worker

The optional Python worker has its own variables (sources to run, queries, credentials, schedule). See [scraper-worker/README.md](../scraper-worker/README.md).
