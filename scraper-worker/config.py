"""
Worker configuration. Every setting is read from an environment variable so the
same image runs locally, in Docker, or on any host (Railway, Fly, a VM, cron).

The domain defaults below (subreddits, YouTube queries, X queries, Reddit scoring
keywords) target Indian personal finance because that is the niche of the demo
channel that ships with Loudd. Override each of them with the matching env var to
point the worker at your own niche. See README.md for the full reference.

Source selection is deliberately conservative:
  * Default SOURCES is "reddit,youtube". Both use either an official API (Reddit
    OAuth) or public pages without logging in (YouTube via yt-dlp).
  * Instagram and X/Twitter log in with a throwaway ("burner") account, which
    breaks those platforms' Terms of Service. They only run when listed in SOURCES
    AND I_ACCEPT_PLATFORM_TOS_RISK=1. Without the flag they are skipped with a
    warning; the worker never crashes over it.
  * The rdt-cli Reddit path also uses a burner cookie, so it follows the same rule.
    Without the flag the worker uses the official Reddit API.
"""
from __future__ import annotations

import os


def _load_env_file() -> None:
    """
    Load KEY=VALUE lines from a local .env file (path from ENV_FILE, default
    ./.env next to this file) into os.environ, without overriding variables that
    are already set. This keeps `python main.py` working locally with no extra
    dependency. Docker (`--env-file`) and hosted platforms set real env vars and
    the image excludes .env, so this is a no-op there.
    """
    path = os.environ.get("ENV_FILE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.isfile(path):
        return
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            if key.startswith("export "):
                key = key[len("export "):].strip()
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
                value = value[1:-1]
            if key and key not in os.environ:
                os.environ[key] = value


_load_env_file()


def _csv(env: str, default: list[str]) -> list[str]:
    """Comma-separated env var -> list. Leading '@' is stripped from each item."""
    raw = os.environ.get(env, "").strip()
    if raw:
        return [x.strip().lstrip("@") for x in raw.split(",") if x.strip()]
    return list(default)


def _int(env: str, default: int) -> int:
    raw = os.environ.get(env, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError:
        print(f"[config] WARNING: {env}={raw!r} is not an integer; using default {default}")
        return default


def _flag(env: str, default: bool = False) -> bool:
    raw = os.environ.get(env, "").strip().lower()
    if not raw:
        return default
    return raw in ("1", "true", "yes", "on")


# ---------------- Database ----------------
# Postgres connection string for the database the Loudd app uses. The worker
# writes to `research_signals` and `cron_runs` (see src/db/schema.ts).
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()

# ---------------- Scheduling ----------------
# Seconds between scrape passes when running as a long-lived loop (default 12h).
RUN_INTERVAL_SECONDS = _int("RUN_INTERVAL_SECONDS", 12 * 3600)
# RUN_ONCE=1 runs a single pass and exits (use with an external cron / scheduler).
# RUN_INTERVAL_SECONDS=0 has the same effect.
RUN_ONCE = _flag("RUN_ONCE") or RUN_INTERVAL_SECONDS <= 0

# ---------------- Terms-of-Service opt-in ----------------
TOS_FLAG = "I_ACCEPT_PLATFORM_TOS_RISK"


def tos_risk_accepted() -> bool:
    """True only when the operator explicitly accepted the ToS risk of burner logins."""
    return _flag(TOS_FLAG)


# ---------------- Instagram (instaloader, burner account, opt-in) ----------------
# No default handles: list the public accounts you want to study in IG_HANDLES.
def ig_handles() -> list[str]:
    return _csv("IG_HANDLES", [])


IG_POSTS_PER_HANDLE = _int("IG_POSTS_PER_HANDLE", 12)
IG_LOOKBACK_DAYS = _int("IG_LOOKBACK_DAYS", 45)
IG_BURNER_USER = os.environ.get("IG_BURNER_USER", "").strip()
IG_BURNER_PASS = os.environ.get("IG_BURNER_PASS", "").strip()
IG_SESSION_B64 = os.environ.get("IG_SESSION_B64", "").strip()

# ---------------- Reddit (official OAuth API, default path) ----------------
# Each entry is name:sort[:timeFilter]:limit. sort is hot|new|top and timeFilter
# (hour|day|week|month|year|all) only applies to top. Example: "python:top:week:20".
DEFAULT_SUBREDDITS = [
    "IndiaInvestments:hot::25",
    "personalfinanceindia:hot::25",
    "IndianStreetBets:hot::20",
    "IndiaTax:hot::20",
    "FIRE_Ind:new::15",
    "developersIndia:top:week:15",
    "IndianStartups:hot::15",
]


def subreddits() -> list[str]:
    return _csv("REDDIT_SUBS", DEFAULT_SUBREDDITS)


# Words that nudge a Reddit post's relevance score upward when they appear in its
# title or body. Tune these to your niche.
DEFAULT_REDDIT_BOOST_WORDS = [
    "sip", "elss", "ulip", "tax", "rbi", "epf", "ppf", "nps", "gst", "ipo",
    "mutual fund", "salary", "esop", "stock", "fd", "loan", "credit card",
    "insurance", "demat",
]


def reddit_boost_words() -> list[str]:
    return [w.lower() for w in _csv("REDDIT_BOOST_WORDS", DEFAULT_REDDIT_BOOST_WORDS)]


REDDIT_CLIENT_ID = os.environ.get("REDDIT_CLIENT_ID", "").strip()
REDDIT_CLIENT_SECRET = os.environ.get("REDDIT_CLIENT_SECRET", "").strip()
# Reddit asks API clients to send a descriptive user agent that names the
# Reddit account responsible for the app. Replace your_username.
REDDIT_USER_AGENT = os.environ.get("REDDIT_USER_AGENT", "").strip() or "web:loudd:v1.0 (by /u/your_username)"
# Optional rdt-cli path: base64 of a burner account's ~/.config/rdt-cli/credential.json.
# Used only together with I_ACCEPT_PLATFORM_TOS_RISK=1; the official API is the fallback.
RDT_CREDENTIAL_B64 = os.environ.get("RDT_CREDENTIAL_B64", "").strip()


def use_rdt_cli() -> bool:
    """Whether the burner-cookie rdt-cli path should be tried before the official API."""
    if not os.environ.get("RDT_CREDENTIAL_B64", "").strip():
        return False
    if not tos_risk_accepted():
        print(
            f"[config] WARNING: RDT_CREDENTIAL_B64 is set but {TOS_FLAG} is not 1. "
            "rdt-cli logs in with a burner Reddit cookie, so it is skipped; "
            "using the official Reddit API instead."
        )
        return False
    return True


# ---------------- YouTube (yt-dlp, no API key) ----------------
DEFAULT_YT_TRENDING_QUERIES = [
    "personal finance India",
    "mutual funds India",
    "how to invest India",
    "income tax India explained",
    "SIP investing India",
]
DEFAULT_YT_BEGINNER_QUERIES = [
    "how to start investing for beginners India",
    "personal finance for beginners India",
    "how to manage money in your 20s India",
    "what to do with first salary India",
    "financial planning for beginners India",
]


def yt_trending_queries() -> list[str]:
    return _csv("YT_TRENDING_QUERIES", DEFAULT_YT_TRENDING_QUERIES)


def yt_beginner_queries() -> list[str]:
    return _csv("YT_BEGINNER_QUERIES", DEFAULT_YT_BEGINNER_QUERIES)


YT_TRENDING_PER_QUERY = _int("YT_TRENDING_PER_QUERY", 8)
YT_MIN_VIEWS = _int("YT_MIN_VIEWS", 20000)
YT_FETCH_COMMENTS = _flag("YT_FETCH_COMMENTS", default=True)
YT_BEGINNER_PER_QUERY = _int("YT_BEGINNER_PER_QUERY", 6)
YT_COMMENT_VIDEOS = _int("YT_COMMENT_VIDEOS", 12)
YT_COMMENTS_PER_VIDEO = _int("YT_COMMENTS_PER_VIDEO", 40)
# Optional workarounds when YouTube bot-blocks datacenter IPs (see README).
YT_PROXY = os.environ.get("YT_PROXY", "").strip()
YT_COOKIES_FILE = os.environ.get("YT_COOKIES_FILE", "").strip()

# ---------------- X / Twitter (twscrape, burner account, opt-in) ----------------
DEFAULT_X_QUERIES = [
    "personal finance India",
    "mutual fund SIP India",
    "income tax India",
]


def x_queries() -> list[str]:
    return _csv("X_QUERIES", DEFAULT_X_QUERIES)


X_PER_QUERY = _int("X_PER_QUERY", 20)
X_MIN_LIKES = _int("X_MIN_LIKES", 50)
# Base64 of a twscrape accounts.db seeded with a burner X login (see capture_x.py).
X_ACCOUNTS_DB_B64 = os.environ.get("X_ACCOUNTS_DB_B64", "").strip()

# ---------------- Source selection ----------------
DEFAULT_SOURCES = "reddit,youtube"
KNOWN_SOURCES = ("reddit", "youtube", "instagram", "twitter")
# Sources that log in with a burner account and therefore break platform ToS.
TOS_GATED_SOURCES = frozenset({"instagram", "twitter"})
_ALIASES = {"x": "twitter", "ig": "instagram", "yt": "youtube"}


def resolve_sources() -> tuple[list[str], list[str]]:
    """
    Work out which sources to run from SOURCES and I_ACCEPT_PLATFORM_TOS_RISK.

    Returns (enabled, warnings). Never raises: unknown names and ToS-gated sources
    without the opt-in flag are dropped and explained in `warnings`.
    """
    raw = os.environ.get("SOURCES", "").strip() or DEFAULT_SOURCES
    requested: list[str] = []
    for item in raw.split(","):
        name = item.strip().lower()
        if not name:
            continue
        name = _ALIASES.get(name, name)
        if name not in requested:
            requested.append(name)

    accepted = tos_risk_accepted()
    enabled: list[str] = []
    warnings: list[str] = []
    for name in requested:
        if name not in KNOWN_SOURCES:
            warnings.append(
                f"unknown source '{name}' in SOURCES (known: {', '.join(KNOWN_SOURCES)}); skipping"
            )
            continue
        if name in TOS_GATED_SOURCES and not accepted:
            warnings.append(
                f"'{name}' is in SOURCES but {TOS_FLAG} is not 1. This source logs in "
                "with a burner account, which violates the platform's Terms of Service, "
                f"so it is opt-in. Skipping it. Set {TOS_FLAG}=1 to run it at your own risk."
            )
            continue
        enabled.append(name)
    return enabled, warnings


def enabled_sources() -> list[str]:
    """Resolve the source list and print any warnings. Convenience for main.py."""
    enabled, warnings = resolve_sources()
    for w in warnings:
        print(f"[config] WARNING: {w}")
    return enabled
