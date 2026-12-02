"""
X / Twitter via twscrape. OPT-IN, see the ToS note below.

Runs each search in X_QUERIES and keeps the tweets above a like floor
(X_MIN_LIKES). Writes `x-finance` signals, which the Researcher treats as "what's
working". (The Researcher matches on the `x-` prefix; the source name is kept
for compatibility with existing data.)

Terms of Service: twscrape drives X's private web API with a logged-in throwaway
("burner") account, which violates X's Terms of Service. The worker only runs it
when SOURCES includes "twitter" (or "x") AND I_ACCEPT_PLATFORM_TOS_RISK=1.

twscrape needs a pre-seeded accounts DB holding the burner login. Provide it
base64-encoded as X_ACCOUNTS_DB_B64 (see capture_x.py and README). Returns
nothing without it.
"""
from __future__ import annotations

import asyncio
import base64
import os
import tempfile

import config
from db import Signal

_DB_PATH = os.path.join(tempfile.gettempdir(), "x_accounts.db")


async def _run() -> list[Signal]:
    if not config.tos_risk_accepted():
        # main.py already filters this out; this guard covers direct callers.
        print(f"[x] {config.TOS_FLAG} is not 1; X/Twitter is opt-in, skipping")
        return []
    if not config.X_ACCOUNTS_DB_B64:
        print("[x] X_ACCOUNTS_DB_B64 not set; skipping")
        return []
    try:
        from twscrape import API, gather
    except Exception as e:
        print(f"[x] twscrape import failed: {e}")
        return []

    try:
        with open(_DB_PATH, "wb") as f:
            f.write(base64.b64decode(config.X_ACCOUNTS_DB_B64))
    except Exception as e:
        print(f"[x] accounts DB decode failed: {e}")
        return []

    api = API(_DB_PATH)
    out: list[Signal] = []
    for q in config.x_queries():
        try:
            tweets = await gather(api.search(f"{q} lang:en", limit=config.X_PER_QUERY))
        except Exception as e:
            print(f"[x] search '{q}' failed: {e}")
            continue
        for t in tweets:
            likes = getattr(t, "likeCount", 0) or 0
            if likes < config.X_MIN_LIKES:
                continue
            user = getattr(getattr(t, "user", None), "username", "") or ""
            out.append(
                Signal(
                    source="x-finance",
                    source_url=getattr(t, "url", None),
                    title=(getattr(t, "rawContent", "") or "").replace("\n", " ")[:300],
                    summary=f"@{user}"[:100],
                    published_at=getattr(t, "date", None),
                    score=min(1.0, likes / 5000),
                    raw_payload={
                        "likes": likes,
                        "retweets": getattr(t, "retweetCount", 0) or 0,
                        "replies": getattr(t, "replyCount", 0) or 0,
                        "user": user,
                    },
                )
            )
        print(f"[x] '{q}': {len(out)} cumulative")
    return out


def scrape() -> list[Signal]:
    return asyncio.run(_run())
