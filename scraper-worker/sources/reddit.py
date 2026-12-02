"""
Reddit via the official OAuth API (app-only client_credentials grant).

This is the default, ToS-compliant Reddit path. It reads the subreddits listed in
REDDIT_SUBS: real questions in people's own words plus an upvote/comment count
that shows what resonates. Writes `reddit-r/<sub>` signals, which the Researcher
treats as "real audience worries". Returns nothing (and logs why) when
REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET are not set.
"""
from __future__ import annotations

import time
from datetime import datetime, timezone

import requests

import config
from db import Signal

_token: dict | None = None


def _get_token() -> str | None:
    global _token
    if not (config.REDDIT_CLIENT_ID and config.REDDIT_CLIENT_SECRET):
        return None
    if _token and time.time() < _token["exp"]:
        return _token["val"]
    try:
        resp = requests.post(
            "https://www.reddit.com/api/v1/access_token",
            auth=(config.REDDIT_CLIENT_ID, config.REDDIT_CLIENT_SECRET),
            data={"grant_type": "client_credentials"},
            headers={"User-Agent": config.REDDIT_USER_AGENT},
            timeout=20,
        )
        if not resp.ok:
            print(f"[reddit] token failed: HTTP {resp.status_code}")
            return None
        data = resp.json()
        _token = {"val": data["access_token"], "exp": time.time() + data.get("expires_in", 3600) - 60}
        return _token["val"]
    except Exception as e:
        print(f"[reddit] token error: {e}")
        return None


def _score(post: dict) -> float:
    """0-1 relevance: engagement, discussion, upvote ratio, plus a bonus for each
    niche keyword (REDDIT_BOOST_WORDS) found in the title or body."""
    engagement = min(post.get("score", 0) / 200, 1.0)
    comment_boost = min(post.get("num_comments", 0) / 100, 0.3)
    ratio_boost = max(0.0, post.get("upvote_ratio", 0.5) - 0.5) * 0.3
    text = f"{post.get('title','')} {post.get('selftext','')}".lower()
    topic_boost = min(sum(1 for w in config.reddit_boost_words() if w in text) * 0.1, 0.4)
    return min(1.0, engagement + comment_boost + ratio_boost + topic_boost)


def _fetch(sub: str, sort: str, tf: str, limit: int, token: str) -> list[dict]:
    url = f"https://oauth.reddit.com/r/{sub}/{sort}?limit={limit}&raw_json=1"
    if sort == "top" and tf:
        url += f"&t={tf}"
    try:
        resp = requests.get(
            url, headers={"Authorization": f"Bearer {token}", "User-Agent": config.REDDIT_USER_AGENT}, timeout=25
        )
        if not resp.ok:
            print(f"[reddit] r/{sub} HTTP {resp.status_code}")
            return []
        return [c["data"] for c in resp.json().get("data", {}).get("children", []) if not c["data"].get("stickied")]
    except Exception as e:
        print(f"[reddit] r/{sub} error: {e}")
        return []


def scrape() -> list[Signal]:
    token = _get_token()
    if not token:
        print("[reddit] REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET not set (or token request failed); skipping")
        return []
    out: list[Signal] = []
    for spec in config.subreddits():
        parts = (spec.split(":") + ["hot", "", "25"])[:4]
        sub, sort, tf, limit = parts[0], parts[1] or "hot", parts[2], int(parts[3] or 25)
        for p in _fetch(sub, sort, tf, limit, token):
            out.append(
                Signal(
                    source=f"reddit-r/{p.get('subreddit', sub)}",
                    source_url=f"https://www.reddit.com{p['permalink']}",
                    title=p.get("title", "")[:300],
                    summary=(p.get("selftext") or "")[:400],
                    published_at=datetime.fromtimestamp(p.get("created_utc", 0), tz=timezone.utc),
                    score=_score(p),
                    raw_payload={
                        "score": p.get("score", 0),
                        "numComments": p.get("num_comments", 0),
                        "upvoteRatio": p.get("upvote_ratio"),
                    },
                )
            )
        print(f"[reddit] r/{sub}: {len(out)} cumulative")
        time.sleep(1)
    return out
