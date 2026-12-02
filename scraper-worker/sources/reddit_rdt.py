"""
Reddit via rdt-cli, a third-party command line client for Reddit's web endpoints,
driven headlessly with a pre-captured burner-account cookie. OPT-IN.

Terms of Service: this uses a logged-in session cookie from a throwaway account
instead of Reddit's official API, which Reddit's terms do not allow. The worker
only uses it when RDT_CREDENTIAL_B64 is set AND I_ACCEPT_PLATFORM_TOS_RISK=1.
Otherwise the official OAuth API (sources/reddit.py) is used. Prefer that.

Reddit refuses anonymous rdt-cli requests from most datacenter IPs, which is why
it needs the burner's `reddit_session` cookie seeded at
~/.config/rdt-cli/credential.json (base64 in RDT_CREDENTIAL_B64; capture it with
`rdt login` or capture_rdt_manual.py, see README).

Returns [] when not configured so the caller falls back to the official API.
Emits the same `reddit-r/<sub>` signals.
"""
from __future__ import annotations

import base64
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import config
from db import Signal
from sources.reddit import _score  # reuse the engagement/keyword scoring

_CRED = Path.home() / ".config" / "rdt-cli" / "credential.json"


def _seed() -> bool:
    if not config.RDT_CREDENTIAL_B64 or not config.tos_risk_accepted():
        return False
    try:
        _CRED.parent.mkdir(parents=True, exist_ok=True)
        _CRED.write_bytes(base64.b64decode(config.RDT_CREDENTIAL_B64))
        return True
    except Exception as e:
        print(f"[rdt] cookie seed failed: {e}")
        return False


def _run(args: list[str]) -> object | None:
    try:
        p = subprocess.run(["rdt", *args, "--json"], capture_output=True, text=True, timeout=60)
        out = json.loads(p.stdout or "{}")
        if not out.get("ok"):
            print(f"[rdt] {' '.join(args)} not ok: {out.get('error')}")
            return None
        return out.get("data")
    except Exception as e:
        print(f"[rdt] {' '.join(args)} error: {e}")
        return None


def _posts(data: object) -> list[dict]:
    # rdt-cli passes through Reddit's RAW listing:
    #   {"kind":"Listing","data":{"children":[{"kind":"t3","data":{...post...}}]}}
    if isinstance(data, dict):
        inner = data.get("data") if isinstance(data.get("data"), dict) else None
        children = (inner or {}).get("children")
        if isinstance(children, list):
            return [c.get("data", c) for c in children if isinstance(c, dict)]
        for k in ("posts", "children", "items", "results"):  # fallbacks
            if isinstance(data.get(k), list):
                return [c.get("data", c) if isinstance(c, dict) else c for c in data[k]]
    if isinstance(data, list):
        return data
    return []


def scrape() -> list[Signal]:
    if not _seed():
        return []  # not configured or not opted in; caller falls back to the official API
    out: list[Signal] = []
    for spec in config.subreddits():
        sub, sort, tf, _limit = (spec.split(":") + ["hot", "", "25"])[:4]
        sort = sort or "hot"
        args = ["sub", sub, "-s", sort]
        if sort == "top" and tf:
            args += ["-t", tf]
        for p in _posts(_run(args)):
            if p.get("stickied"):
                continue
            permalink = p.get("permalink") or ""
            url = f"https://www.reddit.com{permalink}" if permalink.startswith("/") else (permalink or p.get("url"))
            created = p.get("created_utc") or 0
            out.append(
                Signal(
                    source=f"reddit-r/{p.get('subreddit', sub)}",
                    source_url=url,
                    title=(p.get("title") or "")[:300],
                    summary=(p.get("selftext") or "")[:400],
                    published_at=datetime.fromtimestamp(created, tz=timezone.utc) if created else None,
                    score=_score(p),
                    raw_payload={"score": p.get("score", 0), "numComments": p.get("num_comments", 0), "via": "rdt-cli"},
                )
            )
        print(f"[rdt] r/{sub}: {len(out)} cumulative")
    return out
