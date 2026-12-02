"""
Postgres writer for the scraper worker.

Writes normalized signals into the same `research_signals` table the Loudd app's
Researcher reads (see src/db/schema.ts), so the worker is simply one more producer
of signals. Rows are de-duplicated by `source_url`, the same rule the app's own
ingesters use, so re-running a pass never creates duplicates.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

import psycopg
from psycopg.types.json import Jsonb

import config


@dataclass
class Signal:
    source: str                       # e.g. "reddit-r/IndiaInvestments", "youtube-comments"
    title: str                        # the post caption / comment / headline
    source_url: str | None = None     # unique key for de-dupe
    summary: str | None = None
    published_at: datetime | None = None
    score: float | None = None        # 0-1 relevance/engagement
    raw_payload: dict[str, Any] = field(default_factory=dict)


def _dsn() -> str:
    if not config.DATABASE_URL:
        raise RuntimeError(
            "DATABASE_URL is not set. Point it at the Postgres database the Loudd app uses."
        )
    return config.DATABASE_URL


def _connect():
    # prepare_threshold=None turns off psycopg3's automatic prepared statements.
    # Connection poolers in transaction mode (pgBouncer, the Supabase pooler, and
    # similar) hand the same backend connection to different clients, so a
    # prepared statement left behind by one save collides with the next one
    # ("prepared statement _pg3_0 already exists"). It is harmless on a direct
    # connection.
    return psycopg.connect(_dsn(), autocommit=True, prepare_threshold=None)


def save_signals(signals: list[Signal]) -> int:
    """Insert signals, skipping any whose source_url already exists. Returns # inserted."""
    if not signals:
        return 0
    urls = [s.source_url for s in signals if s.source_url]
    with _connect() as conn:
        existing: set[str] = set()
        if urls:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT source_url FROM research_signals WHERE source_url = ANY(%s)",
                    (urls,),
                )
                existing = {row[0] for row in cur.fetchall()}

        # Also de-dupe within this batch (the same URL can appear under two queries).
        seen: set[str] = set()
        to_insert: list[Signal] = []
        for s in signals:
            if s.source_url:
                if s.source_url in existing or s.source_url in seen:
                    continue
                seen.add(s.source_url)
            to_insert.append(s)
        if not to_insert:
            return 0

        with conn.cursor() as cur:
            cur.executemany(
                """
                INSERT INTO research_signals
                    (source, source_url, title, summary, published_at, score, raw_payload)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                [
                    (
                        s.source,
                        s.source_url,
                        s.title[:800],
                        (s.summary or None),
                        s.published_at,
                        s.score,
                        Jsonb(s.raw_payload or {}),
                    )
                    for s in to_insert
                ],
            )
        return len(to_insert)


def log_run(
    route: str,
    status: str,
    started_at: datetime,
    completed_at: datetime,
    duration_ms: int,
    payload: dict[str, Any],
    error: str | None = None,
) -> None:
    """Write a `cron_runs` audit row so worker passes show up next to the app's own jobs."""
    try:
        with _connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO cron_runs
                        (route, status, started_at, completed_at, duration_ms, error, payload)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (route, status, started_at, completed_at, duration_ms, error, Jsonb(payload)),
                )
    except Exception as e:  # auditing is best-effort; never fail the run on it
        print(f"[db] log_run failed: {e}")
