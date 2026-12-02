"""
Scraper worker entrypoint.

Each pass scrapes the enabled sources, writes new rows into the app's
`research_signals` table (de-duplicated by source_url), and records an audit row
in `cron_runs` under the route name "scraper-worker".

Two run modes:
  * Loop (default): run a pass, sleep RUN_INTERVAL_SECONDS (default 12h), repeat.
    Needs no external scheduler, which suits always-on hosts like Railway.
  * Run once: RUN_ONCE=1 (or RUN_INTERVAL_SECONDS=0) runs a single pass and exits.
    Use this with cron, a Kubernetes CronJob, or a manual test. The process exits
    with status 1 if the pass crashed, so schedulers can alert on it.

Scraper modules are imported lazily, so a source that is not enabled never needs
its third-party dependency to import cleanly.
"""
from __future__ import annotations

import importlib
import sys
import time
import traceback
from datetime import datetime, timezone
from typing import Callable

import config
from db import Signal, log_run, save_signals

RUN_ROUTE = "scraper-worker"


def _reddit() -> list[Signal]:
    """Official Reddit OAuth API by default. If the operator opted in to the
    burner-cookie rdt-cli path, try it first and fall back to the official API
    when it returns nothing (its cookie expires periodically)."""
    if config.use_rdt_cli():
        sigs = importlib.import_module("sources.reddit_rdt").scrape()
        if sigs:
            return sigs
        print("[reddit] rdt-cli produced nothing, falling back to the official API")
    return importlib.import_module("sources.reddit").scrape()


def _module_scraper(module: str) -> Callable[[], list[Signal]]:
    def run() -> list[Signal]:
        return importlib.import_module(module).scrape()

    return run


# name -> scrape function. Each returns list[Signal]. Selection happens in
# config.resolve_sources(), which applies the SOURCES list and the ToS opt-in.
SCRAPERS: dict[str, Callable[[], list[Signal]]] = {
    "reddit": _reddit,
    "youtube": _module_scraper("sources.youtube"),
    "instagram": _module_scraper("sources.instagram"),
    "twitter": _module_scraper("sources.twitter"),
}


def run_once() -> None:
    started = datetime.now(timezone.utc)
    report: dict[str, dict] = {}
    all_saved = 0
    enabled = config.enabled_sources()
    print(f"[worker] enabled sources: {enabled}")

    for name in enabled:
        scrape_fn = SCRAPERS[name]
        try:
            signals = scrape_fn()
            saved = save_signals(signals)
            report[name] = {"fetched": len(signals), "saved": saved}
            all_saved += saved
            print(f"[worker] {name}: fetched {len(signals)}, saved {saved}")
        except Exception as e:  # one failing source never stops the others
            report[name] = {"error": str(e)}
            print(f"[worker] {name} FAILED: {e}")
            traceback.print_exc()

    completed = datetime.now(timezone.utc)
    duration_ms = int((completed - started).total_seconds() * 1000)
    failed = [n for n, r in report.items() if "error" in r]
    log_run(
        route=RUN_ROUTE,
        status="error" if failed else "ok",
        started_at=started,
        completed_at=completed,
        duration_ms=duration_ms,
        error=f"failed sources: {', '.join(failed)}" if failed else None,
        payload={"report": report, "totalSaved": all_saved, "durationMs": duration_ms},
    )
    print(f"[worker] done in {duration_ms}ms, total saved {all_saved}: {report}")


def main() -> None:
    if config.RUN_ONCE:
        try:
            run_once()
        except Exception as e:
            print(f"[worker] run crashed: {e}")
            traceback.print_exc()
            sys.exit(1)
        return

    interval = config.RUN_INTERVAL_SECONDS
    while True:
        try:
            run_once()
        except Exception as e:
            print(f"[worker] run crashed: {e}")
            traceback.print_exc()
        print(f"[worker] sleeping {interval}s until next pass")
        time.sleep(interval)


if __name__ == "__main__":
    main()
