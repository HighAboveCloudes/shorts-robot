"""Collect numbers for every posted video into data/stats.json (used by Claude's weekly review)."""
import json, sys, traceback
from datetime import datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

def main():
    posted = json.loads((ROOT / "data/posted.json").read_text())
    out_p = ROOT / "data/stats.json"
    out = json.loads(out_p.read_text()) if out_p.exists() else {}
    now = datetime.now(timezone.utc).isoformat(timespec="minutes")
    yt_ids = {v[f]: k for k, v in posted.items() for f in ("youtube", "youtube_long") if v.get(f)}
    try:
        import youtube
        for vid_id, st in youtube.stats(list(yt_ids)).items():
            out.setdefault(yt_ids[vid_id], {}).setdefault("youtube", []).append({"at": now, **st})
    except Exception:
        traceback.print_exc()
    out_p.write_text(json.dumps(out, indent=2))
    a = ROOT / "data/analytics.json"          # deep insights once a day (docs/GROWTH.md weekly review)
    try:
        last = json.loads(a.read_text()).get("at", "") if a.exists() else ""
        if not last or datetime.fromisoformat(last) < datetime.now(timezone.utc) - timedelta(hours=20):
            import insights; insights.main()
    except Exception:
        traceback.print_exc()

if __name__ == "__main__":
    main()
