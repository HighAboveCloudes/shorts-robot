"""Decide which platforms are due to post right now.

GitHub's own timer is unreliable (runs start up to hours late, some never start), so the workflow
wakes up every 15 minutes and asks this file "is anything due?". A platform is due when the latest
time slot (config.json "slots", UTC hour -> platforms) has passed and that platform hasn't posted
since shortly before that slot, and its last post was at least min_gap_hours ago.

Run directly, it prints `due=true` or `due=false` for the GitHub workflow."""
import json, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EARLY = timedelta(hours=1.5)  # a post this long before a slot (e.g. a manual catch-up) counts for that slot


def last_post(posted, platform):
    times = [r.get(f"{platform}_at") or r.get("date", "") for r in posted.values() if r.get(platform)]
    times = [datetime.fromisoformat(t) for t in times if t]
    return max(times) if times else None


def current_slot(cfg, now):
    hours = sorted(int(h) for h in cfg["slots"])
    cands = [datetime(now.year, now.month, now.day, h, tzinfo=timezone.utc) + timedelta(days=d)
             for d in (-1, 0) for h in hours]
    return max(c for c in cands if c <= now)


def due_platforms(cfg, posted, now=None):
    now = now or datetime.now(timezone.utc)
    if cfg.get("pause") or not cfg.get("slots"):
        return []
    slot = current_slot(cfg, now)
    gap = timedelta(hours=float(cfg.get("min_gap_hours", 2.5)))
    due = []
    for p in cfg["slots"][str(slot.hour)]:
        if p not in cfg["post_to"]:
            continue
        last = last_post(posted, p)
        if last and last >= slot - EARLY:
            continue  # this slot already has its post
        if last and now - last < gap:
            continue  # too soon after the previous post; a later wake-up will catch it
        due.append(p)
    return due


def load():
    cfg = json.loads((ROOT / "config.json").read_text())
    log = ROOT / "data" / "posted.json"
    posted = json.loads(log.read_text()) if log.exists() else {}
    return cfg, posted


if __name__ == "__main__":
    cfg, posted = load()
    d = due_platforms(cfg, posted)
    print(f"due={'true' if d else 'false'}")
    print(f"platforms={','.join(d)}")
    print(f"Due now: {d or 'nothing'}", file=sys.stderr)
