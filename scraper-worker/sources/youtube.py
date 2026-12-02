"""
YouTube via yt-dlp. No API key and no login: it reads public search results and
public comments.

- Trending discovery: run each YT_TRENDING_QUERIES search and keep videos above a
  view floor (YT_MIN_VIEWS). Writes `youtube-finance-trending` signals, which the
  Researcher treats as "what's working".
- Comments (best effort): search YT_BEGINNER_QUERIES for beginner / help videos and
  keep top comments that read like a real question or worry. Writes
  `youtube-comments` signals, which the Researcher treats as "real audience worries".

The source names are part of the contract with src/agents/researcher.ts, so keep
them unchanged even if you retarget the queries to another niche.

Comment extraction is slow and sometimes rate-limited; it can be turned off with
YT_FETCH_COMMENTS=0 and it fails soft. YouTube often bot-blocks datacenter IPs;
YT_PROXY and YT_COOKIES_FILE are the workarounds (see README, Troubleshooting).
"""
from __future__ import annotations

from datetime import datetime, timezone

import yt_dlp

import config
from db import Signal

def _ydl_base() -> dict:
    opts: dict = {"quiet": True, "no_warnings": True, "skip_download": True, "ignoreerrors": True, "socket_timeout": 30}
    if config.YT_PROXY:
        opts["proxy"] = config.YT_PROXY
    if config.YT_COOKIES_FILE:
        opts["cookiefile"] = config.YT_COOKIES_FILE
    return opts


def _looks_like_worry(text: str) -> bool:
    t = (text or "").strip()
    if len(t) < 25 or len(t) > 320:
        return False
    low = t.lower()
    if any(w in low for w in ["http", "t.me/", "whatsapp", "telegram", "dm me", "guaranteed", "sure shot", "signal", "mentor"]):
        return False
    if low.split(" ")[0] in ("nice", "great", "thanks", "super", "love", "awesome", "best", "wow", "amazing"):
        return False
    worry_bits = ["should i", "how do i", "how to start", "how to invest", "what if", "is it okay", "is it safe",
                  "can i", "am i", "confused", "worried", "stuck", "no idea", "where do", "i have", "i'm 2", "at 2"]
    return "?" in t or any(b in low for b in worry_bits)


def _trending() -> list[Signal]:
    # Flat extraction returns view_count + title quickly WITHOUT triggering video
    # format selection (which errors on many videos). Flat mode has no description
    # or upload date, which is fine for a trending signal.
    out: list[Signal] = []
    with yt_dlp.YoutubeDL({**_ydl_base(), "extract_flat": True}) as ydl:
        for q in config.yt_trending_queries():
            try:
                info = ydl.extract_info(f"ytsearch{config.YT_TRENDING_PER_QUERY}:{q}", download=False)
            except Exception as e:
                print(f"[yt] trending '{q}' failed: {e}")
                continue
            for v in (info or {}).get("entries", []) or []:
                if not v:
                    continue
                views = v.get("view_count") or 0
                if views < config.YT_MIN_VIEWS:
                    continue
                vid = v.get("id")
                out.append(
                    Signal(
                        source="youtube-finance-trending",
                        source_url=v.get("url") or (f"https://youtube.com/watch?v={vid}" if vid else None),
                        title=(v.get("title") or "")[:300],
                        summary=(v.get("channel") or v.get("uploader") or "")[:120],
                        published_at=None,
                        score=min(1.0, views / 500_000),
                        raw_payload={"viewCount": views, "channelTitle": v.get("channel"), "durationSeconds": v.get("duration")},
                    )
                )
    return out


def _comments() -> list[Signal]:
    if not config.YT_FETCH_COMMENTS:
        return []
    # Find beginner/help videos, then pull their top comments.
    video_ids: list[tuple[str, str]] = []
    with yt_dlp.YoutubeDL({**_ydl_base(), "extract_flat": True}) as ydl:
        for q in config.yt_beginner_queries():
            try:
                info = ydl.extract_info(f"ytsearch{config.YT_BEGINNER_PER_QUERY}:{q}", download=False)
            except Exception:
                continue
            for v in (info or {}).get("entries", []) or []:
                if v and v.get("id"):
                    video_ids.append((v["id"], v.get("title") or ""))
    video_ids = video_ids[: config.YT_COMMENT_VIDEOS]

    out: list[Signal] = []
    copts = {
        **_ydl_base(),
        "getcomments": True,
        "ignore_no_formats_error": True,  # comment extraction must not die on video-format errors
        "extractor_args": {"youtube": {"max_comments": [str(config.YT_COMMENTS_PER_VIDEO), "all", "0", "0"], "comment_sort": ["top"]}},
    }
    with yt_dlp.YoutubeDL(copts) as ydl:
        for vid, vtitle in video_ids:
            try:
                info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
            except Exception as e:
                print(f"[yt] comments {vid} failed: {e}")
                continue
            for c in (info or {}).get("comments", []) or []:
                text = c.get("text", "")
                if not _looks_like_worry(text):
                    continue
                out.append(
                    Signal(
                        source="youtube-comments",
                        source_url=f"https://youtube.com/watch?v={vid}&lc={c.get('id')}",
                        title=text.strip().replace("\n", " ")[:300],
                        summary=f"Comment on: {vtitle}"[:200],
                        published_at=None,
                        score=min(1.0, (c.get("like_count") or 0) / 200),
                        raw_payload={"likeCount": c.get("like_count") or 0, "videoTitle": vtitle},
                    )
                )
    return out


def scrape() -> list[Signal]:
    out = _trending()
    print(f"[yt] trending: {len(out)}")
    try:
        cs = _comments()
        out.extend(cs)
        print(f"[yt] comments: {len(cs)}")
    except Exception as e:
        print(f"[yt] comments pass failed: {e}")
    return out
