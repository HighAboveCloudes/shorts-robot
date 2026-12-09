"""Scheduled run: for each platform this time slot posts to, take the next script that platform hasn't had,
build it, post it, and remember it in data/posted.json. Platforms move through the queue independently,
so YouTube can post 3 a day while Instagram posts 2. One platform failing doesn't stop the other;
a failure makes the GitHub run go red, which emails you."""
import json, os, sys, traceback
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
LOG = ROOT / "data" / "posted.json"


def slot_platforms(cfg, now):
    """Which platforms this run posts to. Scheduled runs use config 'slots' (UTC hour -> platforms),
    picking the latest slot at or before now (GitHub often starts runs late). Manual runs post everywhere."""
    slots = cfg.get("slots")
    if os.environ.get("GITHUB_EVENT_NAME") != "schedule" or not slots:
        return list(cfg["post_to"]), None
    hours = sorted(int(h) for h in slots)
    past = [h for h in hours if h <= now.hour] or [hours[-1]]
    h = past[-1]
    return [p for p in slots[str(h)] if p in cfg["post_to"]], h


def main():
    cfg = json.loads((ROOT / "config.json").read_text())
    dry = os.environ.get("DRY_RUN") == "true"
    if cfg.get("pause") and not dry:
        print("Paused in config.json, nothing posted."); return 0
    posted = json.loads(LOG.read_text()) if LOG.exists() else {}
    now = datetime.now(timezone.utc)
    platforms, slot = slot_platforms(cfg, now)

    # A late scheduled run must not double-post: skip platforms that already posted within the gap.
    gap = float(cfg.get("min_gap_hours", 2.5))
    if os.environ.get("GITHUB_EVENT_NAME") == "schedule" and not dry:
        keep = []
        for p in platforms:
            last = max((r.get(f"{p}_at", r.get("date", "")) for r in posted.values() if r.get(p)), default="")
            hrs = (now - datetime.fromisoformat(last)).total_seconds() / 3600 if last else 99
            if hrs < gap:
                print(f"{p}: posted {hrs:.1f}h ago, skipping it this run.")
            else:
                keep.append(p)
        platforms = keep
    print(f"Slot {slot} UTC, posting to: {platforms or 'nothing'}")

    queue = sorted((ROOT / "scripts" / "queue").glob("*.json"))
    plan = {}  # script path -> platforms to post it to
    for p in platforms:
        nxt = next((q for q in queue if not posted.get(q.stem, {}).get(p)), None)
        if nxt is None:
            print(f"QUEUE EMPTY for {p}: no script waiting. Add more to scripts/queue.")
            continue
        plan.setdefault(nxt, []).append(p)
    if dry and not plan and queue:
        plan[queue[-1]] = []
    if not plan:
        return 1 if platforms else 0

    import build
    failed = False
    for path, plats in plan.items():
        sc = json.loads(path.read_text()); vid = sc["id"]
        video = build.build(str(path))
        if dry:
            print("Test run: video built, nothing posted."); continue
        rec = posted.setdefault(vid, {})
        for p in plats:
            try:
                if p == "youtube":
                    import youtube
                    y = sc["youtube"]
                    rec["youtube"] = youtube.upload(str(video), y["title"], y["description"], y.get("tags", []), y.get("ai_realistic", False))
                elif p == "instagram":
                    import instagram
                    rec["instagram"] = instagram.publish_reel(str(video), sc["instagram"]["caption"])
                rec[f"{p}_at"] = datetime.now(timezone.utc).isoformat(timespec="minutes")
                print(f"{p} posted {vid}:", rec[p])
            except Exception:
                traceback.print_exc(); failed = True
        rec["date"] = datetime.now(timezone.utc).isoformat(timespec="minutes")
        LOG.write_text(json.dumps(posted, indent=2))
    for p in cfg["post_to"]:
        left = sum(1 for q in queue if not posted.get(q.stem, {}).get(p))
        print(f"Scripts left for {p}: {left}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
