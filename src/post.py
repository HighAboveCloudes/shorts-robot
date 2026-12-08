"""Daily run: take the next script from scripts/queue, build the video, post it to YouTube and Instagram,
and remember what was posted in data/posted.json. Each platform is tried separately, so one failing
doesn't stop the other; a failure makes the GitHub run go red, which emails you."""
import json, os, sys, traceback
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
LOG = ROOT / "data" / "posted.json"

def main():
    cfg = json.loads((ROOT / "config.json").read_text())
    dry = os.environ.get("DRY_RUN") == "true"
    if cfg.get("pause") and not dry:
        print("Paused in config.json, nothing posted."); return 0
    posted = json.loads(LOG.read_text()) if LOG.exists() else {}
    # A late scheduled run must not post twice in one day (e.g. after a manual post the same evening).
    last = max((r.get("date", "") for r in posted.values()), default="")
    if os.environ.get("GITHUB_EVENT_NAME") == "schedule" and last and not dry:
        hours = (datetime.now(timezone.utc) - datetime.fromisoformat(last)).total_seconds() / 3600
        if hours < 12:
            print(f"Already posted {hours:.1f}h ago, skipping this scheduled run."); return 0
    queue = sorted((ROOT / "scripts" / "queue").glob("*.json"))
    todo = [p for p in queue if not all(posted.get(p.stem, {}).get(k) for k in cfg["post_to"])]
    if not todo:
        print("QUEUE EMPTY: no script waiting. Claude's weekly task should add more."); return 1
    path = todo[0]; sc = json.loads(path.read_text()); vid = sc["id"]
    rec = posted.setdefault(vid, {})
    import build
    video = build.build(str(path))
    if dry:
        print("Test run: video built, nothing posted."); return 0
    failed = False
    if "youtube" in cfg["post_to"] and not rec.get("youtube"):
        try:
            import youtube
            y = sc["youtube"]
            rec["youtube"] = youtube.upload(str(video), y["title"], y["description"], y.get("tags", []), y.get("ai_realistic", False))
            print("YouTube posted:", rec["youtube"])
        except Exception:
            traceback.print_exc(); failed = True
    if "instagram" in cfg["post_to"] and not rec.get("instagram"):
        try:
            import instagram
            rec["instagram"] = instagram.publish_reel(str(video), sc["instagram"]["caption"])
            print("Instagram posted:", rec["instagram"])
        except Exception:
            traceback.print_exc(); failed = True
    rec["date"] = datetime.now(timezone.utc).isoformat(timespec="minutes")
    LOG.write_text(json.dumps(posted, indent=2))
    left = len(todo) - (0 if failed else 1)
    print(f"Scripts left in queue: {left}")
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
