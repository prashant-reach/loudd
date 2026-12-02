# Loudd scraper worker

A small, headless Python worker that collects research signals ("what people are
asking" and "what is working") from public platforms and writes them into the
Postgres database the Loudd app uses. The app's Researcher agent reads those rows
when it plans new topics.

The app also has its own lightweight ingesters. This worker exists for sources
that need tools a serverless Next.js function cannot run well, such as yt-dlp, or
that are slow enough to belong in a long-running process.

## Architecture

```
  sources/*.py                    Postgres (same DB as the app)            Next.js app
 ┌──────────────────┐  insert   ┌────────────────────────────────┐  read  ┌────────────────────────┐
 │ reddit (API)     │ ────────▶ │ research_signals               │ ─────▶ │ Researcher agent       │
 │ youtube (yt-dlp) │           │   de-duplicated by source_url  │        │ src/agents/researcher.ts│
 │ instagram  opt-in│           │ cron_runs (one audit row/pass) │        └────────────────────────┘
 │ twitter    opt-in│           └────────────────────────────────┘
 └──────────────────┘
```

1. `main.py` resolves which sources are enabled (see "Choosing sources" below).
2. Each source returns a list of `Signal` objects (`db.py`).
3. `db.save_signals` inserts them into `research_signals`, skipping any row whose
   `source_url` already exists, so re-running a pass never creates duplicates.
4. One audit row per pass goes into `cron_runs` with route `scraper-worker`,
   holding per-source fetched and saved counts and any errors.
5. A failing source is logged and skipped; the other sources still run.

Both tables are defined in `src/db/schema.ts`. Run the app's migrations before
starting the worker so they exist.

The `source` values the worker writes are part of the contract with the
Researcher, which buckets signals by name. Keep them unchanged even if you point
the worker at a different niche:

| `source` value | Written by | Researcher bucket |
|---|---|---|
| `reddit-r/<subreddit>` | Reddit | real audience worries |
| `youtube-finance-trending` | YouTube search | what's working |
| `youtube-comments` | YouTube comments | real audience worries |
| `instagram-<handle>` | Instagram (opt-in) | what's working |
| `x-finance` | X / Twitter (opt-in) | what's working |

## Sources

| Source | Tool | Credentials | Default | Terms of Service status |
|---|---|---|---|---|
| Reddit | Official OAuth API (`requests`) | Free Reddit "script" app: `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | On | Official API. Subject to Reddit's Data API terms (free tier is for non-commercial use; check the terms for your case). |
| Reddit, rdt-cli path | [rdt-cli](https://pypi.org/project/rdt-cli/) | Burner account cookie: `RDT_CREDENTIAL_B64` | Off | Not the official API; uses a logged-in session cookie. Requires `I_ACCEPT_PLATFORM_TOS_RISK=1`. |
| YouTube | [yt-dlp](https://github.com/yt-dlp/yt-dlp) | None | On | Not an official API. Reads public search results and comments without logging in. YouTube's terms restrict automated access, so review them for your use. |
| Instagram | [instaloader](https://instaloader.github.io/) | Burner account session | Off | Scraping while logged in with a burner account. Violates Instagram's Terms of Use. Requires `I_ACCEPT_PLATFORM_TOS_RISK=1`. |
| X / Twitter | [twscrape](https://github.com/vladkens/twscrape) | Burner account (twscrape `accounts.db`) | Off | Scraping X's private web API with a burner account. Violates X's Terms of Service. Requires `I_ACCEPT_PLATFORM_TOS_RISK=1`. |

Every source fails soft: if its credentials are missing it logs a line and
returns nothing, and the rest of the pass continues.

### Choosing sources

`SOURCES` is a comma-separated list. The default is `reddit,youtube`.

Instagram, X/Twitter and the rdt-cli Reddit path are opt-in. To run one you must
both list it in `SOURCES` and set `I_ACCEPT_PLATFORM_TOS_RISK=1`. If you list it
without the flag, the worker logs a warning like the one below, skips that source
and carries on with the rest:

```
[config] WARNING: 'instagram' is in SOURCES but I_ACCEPT_PLATFORM_TOS_RISK is not 1. ...
```

`x` is accepted as an alias for `twitter`. Unknown names are skipped with a warning.
For Reddit, setting `RDT_CREDENTIAL_B64` without the flag also logs a warning and
the worker uses the official API.

### Demo defaults and retargeting

The default subreddits, YouTube queries, X queries and Reddit scoring keywords
target Indian personal finance, because that is the niche of the demo channel
that ships with Loudd ("Quiet Money"). Every one of them can be overridden with an
env var (`REDDIT_SUBS`, `REDDIT_BOOST_WORDS`, `YT_TRENDING_QUERIES`,
`YT_BEGINNER_QUERIES`, `X_QUERIES`). Instagram has no default handles: list the
public accounts you want to study in `IG_HANDLES`.

## Environment variables

Only `DATABASE_URL` is required. List values are comma-separated; a leading `@` on
a handle is stripped. An empty value means "use the default". `.env.example` lists
the same variables.

| Name | Default | Description |
|---|---|---|
| `DATABASE_URL` | (none, required) | Postgres URL of the Loudd app database. Transaction-mode pooler URLs work (prepared statements are disabled). |
| `ENV_FILE` | `./.env` next to `config.py` | Local `.env` file to load for `python main.py`. Variables already set in the environment win. Set this in the shell, not inside the file. |
| `RUN_INTERVAL_SECONDS` | `43200` (12h) | Seconds to sleep between passes in loop mode. `0` means run once. |
| `RUN_ONCE` | `0` | `1` runs a single pass and exits (status 1 if the pass crashed). |
| `SOURCES` | `reddit,youtube` | Sources to run: `reddit`, `youtube`, `instagram`, `twitter` (alias `x`). |
| `I_ACCEPT_PLATFORM_TOS_RISK` | `0` | Must be `1` for Instagram, X/Twitter and the rdt-cli Reddit path to run. |
| `REDDIT_CLIENT_ID` | (empty) | Client ID of a Reddit "script" app. Reddit is skipped without it. |
| `REDDIT_CLIENT_SECRET` | (empty) | Secret of that app. |
| `REDDIT_USER_AGENT` | `web:loudd:v1.0 (by /u/your_username)` | User agent sent to Reddit. Reddit asks for a descriptive one naming your account; replace `your_username`. |
| `REDDIT_SUBS` | 7 Indian personal finance subs (see `config.py`) | Entries of the form `name:sort[:timeFilter]:limit`. `sort` is `hot`, `new` or `top`; `timeFilter` (`hour`, `day`, `week`, `month`, `year`, `all`) only applies to `top`. Example: `python:top:week:20,learnpython:hot::25`. |
| `REDDIT_BOOST_WORDS` | Indian personal finance terms (see `config.py`) | Keywords that raise a post's relevance score when found in its title or body. |
| `RDT_CREDENTIAL_B64` | (empty) | Opt-in. Base64 of a burner account's rdt-cli `credential.json`. Tried before the official API when the ToS flag is set; the official API is the fallback. |
| `YT_TRENDING_QUERIES` | 5 Indian personal finance queries | YouTube searches for the "what's working" pass. |
| `YT_BEGINNER_QUERIES` | 5 beginner personal finance queries | YouTube searches whose videos are mined for audience questions in the comments. |
| `YT_TRENDING_PER_QUERY` | `8` | Results fetched per trending query. |
| `YT_MIN_VIEWS` | `20000` | Videos below this view count are dropped. |
| `YT_FETCH_COMMENTS` | `1` | `0` turns off the (slower) comments pass. |
| `YT_BEGINNER_PER_QUERY` | `6` | Results fetched per beginner query when collecting videos for comments. |
| `YT_COMMENT_VIDEOS` | `12` | Maximum videos whose comments are read per pass. |
| `YT_COMMENTS_PER_VIDEO` | `40` | Top comments read per video. |
| `YT_PROXY` | (empty) | Proxy URL for yt-dlp, e.g. `http://user:pass@host:port` or `socks5://host:port`. |
| `YT_COOKIES_FILE` | (empty) | Path to a Netscape-format `cookies.txt` for yt-dlp. |
| `IG_HANDLES` | (empty) | Opt-in. Public Instagram handles to study. Empty means Instagram is skipped. |
| `IG_BURNER_USER` | (empty) | Burner account username. |
| `IG_SESSION_B64` | (empty) | Base64 of an instaloader session file (preferred over a password). |
| `IG_BURNER_PASS` | (empty) | Password fallback when no session is set. More likely to trigger challenges. |
| `IG_POSTS_PER_HANDLE` | `12` | Most recent posts read per handle. |
| `IG_LOOKBACK_DAYS` | `45` | Posts older than this are ignored. |
| `X_ACCOUNTS_DB_B64` | (empty) | Opt-in. Base64 of a twscrape `accounts.db` holding the burner login. |
| `X_QUERIES` | 3 Indian personal finance queries | X searches to run (`lang:en` is appended). |
| `X_PER_QUERY` | `20` | Tweets fetched per query. |
| `X_MIN_LIKES` | `50` | Tweets below this like count are dropped. |

## Running locally

Requires Python 3.10 or newer.

```bash
cd scraper-worker
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env      # then set DATABASE_URL and REDDIT_CLIENT_ID / SECRET
RUN_ONCE=1 python main.py # one pass, then exit
python main.py            # loop: a pass every RUN_INTERVAL_SECONDS
```

`config.py` reads `.env` itself, so there is no need to `source` it (which would
break on values with spaces). Variables you export in the shell take precedence.

To check the results:

```sql
select source, count(*) from research_signals
where observed_at > now() - interval '1 day'
group by source order by count(*) desc;

select status, started_at, duration_ms, error, payload
from cron_runs where route = 'scraper-worker'
order by started_at desc limit 5;
```

## Running with Docker

The image is self-contained and does not depend on any hosting platform.

```bash
cd scraper-worker
docker build -t loudd-scraper .

# Long-running loop (a pass every RUN_INTERVAL_SECONDS)
docker run -d --name loudd-scraper --restart unless-stopped --env-file .env loudd-scraper

# Single pass, for a host cron job or a quick test
docker run --rm --env-file .env -e RUN_ONCE=1 loudd-scraper
```

Notes:

- `--env-file` takes values literally, so do not quote them and do not put comments
  on the same line as a value.
- If Postgres runs on your host machine, `localhost` inside the container is the
  container itself. Use `host.docker.internal` (Docker Desktop) or
  `--network host` (Linux).
- To use `YT_COOKIES_FILE`, mount the file read-only, for example
  `-v $PWD/cookies.txt:/secrets/cookies.txt:ro -e YT_COOKIES_FILE=/secrets/cookies.txt`.
- The image runs as an unprivileged user and `.dockerignore` keeps `.env`, burner
  session files and `accounts.db` out of the build context.

An example host crontab entry for twice-daily runs:

```
0 */12 * * * docker run --rm --env-file /path/to/scraper-worker/.env -e RUN_ONCE=1 loudd-scraper
```

## Deploying on Railway (optional)

`railway.json` builds the Dockerfile and starts `python main.py` in loop mode,
restarting on failure. With the [Railway CLI](https://docs.railway.com/guides/cli):

```bash
cd scraper-worker
railway init          # or: railway link, to use an existing project
railway up --detach   # builds the Dockerfile and deploys
```

Then set the variables in the service's Variables tab (at least `DATABASE_URL`)
and watch the deploy logs for the first pass. If you prefer Railway's cron
scheduler over the built-in loop, set `RUN_ONCE=1` and a cron schedule on the
service so each run exits after one pass.

Any other container host (Fly.io, Render, a VM, Kubernetes) works the same way:
run the image with the env vars set, either as an always-on worker (loop mode) or
as a scheduled job with `RUN_ONCE=1`.

## Source setup

### Reddit (official API, recommended)

1. Log in to Reddit and open https://www.reddit.com/prefs/apps.
2. Create an app of type **script**. Any redirect URI works (e.g. `http://localhost`).
3. Set `REDDIT_CLIENT_ID` (the string under the app name), `REDDIT_CLIENT_SECRET`,
   and `REDDIT_USER_AGENT` with your Reddit username.

The worker uses the app-only `client_credentials` grant, so it reads public
subreddits and never acts as a user.

### YouTube

Nothing to configure. See Troubleshooting if it returns zero results on a server.

## Burner-account sources (Instagram, X, rdt-cli)

> **Terms of Service warning.** The tools in this section log in to Instagram, X
> or Reddit with a throwaway ("burner") account and read data through
> non-official endpoints. This violates those platforms' Terms of Service. The
> accounts can be challenged, rate-limited or banned at any time, and you are
> responsible for how you use them. They are off by default and only run with
> `I_ACCEPT_PLATFORM_TOS_RISK=1`. Never use a brand or personal account. Prefer
> the official Reddit API and YouTube sources where you can.

The captured files below (`session-*`, `accounts.db`, `credential.json`) are live
login credentials. The repository's `.gitignore` and the worker's `.dockerignore`
exclude them. Store the base64 values in your platform's secret manager and
delete the local files afterwards.

`base64 < file | tr -d '\n'` prints a single-line value on macOS and Linux. Pipe it
to `pbcopy` (macOS) or `xclip -selection clipboard` (Linux) to copy it.

### Instagram

Capture a session on your own machine (not on the server; a fresh login from a
datacenter IP is likely to be challenged). Pick one method:

- **From a browser that is already logged in** (fewest challenges). Log in to the
  burner account in Firefox (most reliable on macOS) or Chrome, then:
  ```bash
  pip install instaloader browser_cookie3
  python capture_ig_browser.py            # or: python capture_ig_browser.py chrome
  ```
- **Username and password** (prompts for 2FA if enabled):
  ```bash
  pip install instaloader
  python capture_ig.py
  ```

Both write `session-<username>`. Then set:

```
SOURCES=reddit,youtube,instagram
I_ACCEPT_PLATFORM_TOS_RISK=1
IG_BURNER_USER=<burner username>
IG_SESSION_B64=<output of: base64 < session-<username> | tr -d '\n'>
IG_HANDLES=<comma-separated public handles to study>
```

The scraper paces itself (a few seconds between profiles). Keep the handle list
short and the interval at 12h or more.

### X / Twitter

1. Log in to the burner account at https://x.com in a browser.
2. In DevTools, open Application (Storage in Firefox) > Cookies > `https://x.com`
   and copy the values of `auth_token` and `ct0`.
3. Run on your own machine:
   ```bash
   pip install twscrape
   python capture_x.py
   ```
   It writes `accounts.db` and runs a three-tweet test search.
4. Set:
   ```
   SOURCES=reddit,youtube,twitter
   I_ACCEPT_PLATFORM_TOS_RISK=1
   X_ACCOUNTS_DB_B64=<output of: base64 < accounts.db | tr -d '\n'>
   X_QUERIES=<your searches>
   ```

### Reddit via rdt-cli

Only useful if you cannot use the official API. Reddit refuses anonymous rdt-cli
requests from most datacenter IPs, so it needs a burner account's
`reddit_session` cookie.

- **Automatic:** log in to the burner account in your browser, then
  ```bash
  pipx install rdt-cli    # or: uv tool install rdt-cli
  rdt login               # reads the reddit_session cookie from your browser
  rdt whoami              # confirm it is the burner account
  ```
- **Manual** (when `rdt login` cannot read the browser's encrypted cookies): copy
  the `reddit_session` cookie value from DevTools and run
  `python capture_rdt_manual.py`.

Both produce `~/.config/rdt-cli/credential.json`. Set
`RDT_CREDENTIAL_B64=<output of: base64 < ~/.config/rdt-cli/credential.json | tr -d '\n'>`
and `I_ACCEPT_PLATFORM_TOS_RISK=1`. Also keep `REDDIT_CLIENT_ID` and
`REDDIT_CLIENT_SECRET` set: the worker falls back to the official API whenever
rdt-cli returns nothing (its cookie expires periodically).

## Troubleshooting

**YouTube returns 0 results on a server but works on my laptop.** YouTube often
bot-blocks datacenter IP ranges (Railway, AWS, GCP and similar). The log shows
`[yt] trending: 0` or "Sign in to confirm you're not a bot". Options, roughly in
order of preference:

1. Set `YT_PROXY` to a residential or ISP proxy.
2. Set `YT_COOKIES_FILE` to a `cookies.txt` exported from a browser session on
   youtube.com (yt-dlp's documentation explains how to export one). Use a
   throwaway Google account, since automated use can get it flagged.
3. Run the worker from a non-datacenter network.
4. Upgrade yt-dlp (`pip install -U yt-dlp`, or bump it in `requirements.txt`).
   YouTube changes often and old versions break.

**`[reddit] REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET not set ... skipping`.** Set
both variables. A `token failed: HTTP 401` means the ID or secret is wrong; make
sure the app type is "script".

**`[reddit] r/<sub> HTTP 403` or `404`.** The subreddit is private, banned or
misspelled in `REDDIT_SUBS`.

**`'instagram' is in SOURCES but I_ACCEPT_PLATFORM_TOS_RISK is not 1`.** Working
as intended. Read the ToS warning above, then set the flag if you accept the risk.

**`[ig] IG_HANDLES is empty`.** Instagram has no default handles. Set `IG_HANDLES`.

**`[ig] session load failed` or login challenges.** The session expired or
Instagram flagged it. Re-capture with `capture_ig_browser.py` from a browser where
the burner account is logged in, and update `IG_SESSION_B64`.

**`[x] search ... failed` or zero tweets.** The cookies in `accounts.db` expired or
the account was locked. Log in again in a browser and re-run `capture_x.py`.

**`prepared statement "_pg3_0" already exists`.** This should not happen because
the worker disables prepared statements. If you changed `db.py`, keep
`prepare_threshold=None` when connecting through a transaction-mode pooler.

**`relation "research_signals" does not exist`.** Run the app's database
migrations against the same `DATABASE_URL` first.

**`DATABASE_URL is not set`.** Set it in `.env`, `--env-file`, or your host's
variables.
