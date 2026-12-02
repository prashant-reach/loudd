"""
Instagram scraper (headless, via instaloader). OPT-IN, see the ToS note below.

For each handle in IG_HANDLES, pulls recent posts with their engagement (likes,
comments, views) and flags BREAKOUTS: posts with at least 1.5x that account's own
median likes. The Researcher treats `instagram-<handle>` signals as evidence of
what is working right now.

Terms of Service: Instagram does not offer an API for reading other accounts'
posts, so this logs in with a throwaway ("burner") account, which violates
Instagram's Terms of Use. The worker only runs it when SOURCES includes
"instagram" AND I_ACCEPT_PLATFORM_TOS_RISK=1. Never use your brand or personal
account here; burner accounts get challenged or banned.

Auth: prefer a pre-captured session (IG_SESSION_B64, see capture_ig.py and
capture_ig_browser.py); fall back to IG_BURNER_USER / IG_BURNER_PASS.
"""
from __future__ import annotations

import base64
import os
import statistics
import tempfile
import time
from datetime import datetime, timedelta, timezone

import instaloader

import config
from db import Signal

_SESSION_FILE = os.path.join(tempfile.gettempdir(), "ig_session")


def _login() -> instaloader.Instaloader | None:
    L = instaloader.Instaloader(
        quiet=True,
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        download_comments=False,
        save_metadata=False,
        max_connection_attempts=2,
    )
    user = config.IG_BURNER_USER
    # 1) Pre-captured session (most reliable: no login challenge at runtime).
    if config.IG_SESSION_B64 and user:
        try:
            with open(_SESSION_FILE, "wb") as f:
                f.write(base64.b64decode(config.IG_SESSION_B64))
            L.load_session_from_file(user, _SESSION_FILE)
            print(f"[ig] loaded session for {user}")
            return L
        except Exception as e:
            print(f"[ig] session load failed ({e}); trying password login")
    # 2) Username + password fallback.
    if user and config.IG_BURNER_PASS:
        try:
            L.login(user, config.IG_BURNER_PASS)
            print(f"[ig] logged in as {user}")
            return L
        except Exception as e:
            print(f"[ig] password login failed: {e}")
            return None
    print("[ig] no burner credentials set (IG_SESSION_B64 or IG_BURNER_PASS with IG_BURNER_USER); skipping Instagram")
    return None


def _caption_title(caption: str | None) -> str:
    if not caption:
        return "(no caption)"
    first = caption.strip().splitlines()[0].strip()
    return (first or caption.strip())[:200]


def scrape() -> list[Signal]:
    if not config.tos_risk_accepted():
        # main.py already filters this out; this guard covers direct callers.
        print(f"[ig] {config.TOS_FLAG} is not 1; Instagram is opt-in, skipping")
        return []
    handles = config.ig_handles()
    if not handles:
        print("[ig] IG_HANDLES is empty, nothing to scrape; skipping Instagram")
        return []
    L = _login()
    if L is None:
        return []

    cutoff = datetime.now(timezone.utc) - timedelta(days=config.IG_LOOKBACK_DAYS)
    out: list[Signal] = []

    for handle in handles:
        try:
            profile = instaloader.Profile.from_username(L.context, handle)
        except Exception as e:
            print(f"[ig] {handle}: profile fetch failed: {e}")
            time.sleep(5)
            continue

        posts_meta = []
        try:
            for post in profile.get_posts():
                if post.date_utc.replace(tzinfo=timezone.utc) < cutoff:
                    break  # get_posts is newest-first
                posts_meta.append(post)
                if len(posts_meta) >= config.IG_POSTS_PER_HANDLE:
                    break
        except Exception as e:
            print(f"[ig] {handle}: post iteration stopped: {e}")

        if not posts_meta:
            time.sleep(4)
            continue

        median_likes = statistics.median([p.likes for p in posts_meta]) or 1
        for p in posts_meta:
            is_breakout = p.likes >= 1.5 * median_likes
            views = getattr(p, "video_view_count", None) if p.is_video else None
            out.append(
                Signal(
                    source=f"instagram-{handle}",
                    source_url=f"https://www.instagram.com/p/{p.shortcode}/",
                    title=_caption_title(p.caption),
                    summary=(p.caption or "")[:400],
                    published_at=p.date_utc.replace(tzinfo=timezone.utc),
                    score=min(1.0, p.likes / 100_000),
                    raw_payload={
                        "creator": handle,
                        "likes": p.likes,
                        "comments": p.comments,
                        "views": views,
                        "isVideo": p.is_video,
                        "isBreakout": is_breakout,
                        "medianLikes": round(median_likes),
                    },
                )
            )
        print(f"[ig] {handle}: {len(posts_meta)} posts, median likes {round(median_likes)}")
        time.sleep(6)  # pace requests; rapid profile fetches trigger login challenges

    return out
