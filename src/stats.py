"""Collect numbers for every posted video into data/stats.json (used by Claude's weekly review)."""
import json, sys, traceback
from datetime import datetime, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

def main():
    posted = json.loads((ROOT / "data/posted.json").read_text())
    out_p = ROOT / "data/stats.json"
    out = json.loads(out_p.read_text()) if out_p.exists() else {}
    now = datetime.now(timezone.utc).isoformat(timespec="minutes")
    yt_ids = {v["youtube"]: k for k, v in posted.items() if v.get("youtube")}
    try:
        import youtube
        for vid_id, st in youtube.stats(list(yt_ids)).items():
            out.setdefault(yt_ids[vid_id], {}).setdefault("youtube", []).append({"at": now, **st})
    except Exception:
        traceback.print_exc()
    try:
        import instagram
        for k, v in posted.items():
            if v.get("instagram"):
                r = instagram.insights(v["instagram"])
                vals = {m["name"]: m["values"][0]["value"] for m in r.get("data", [])}
                out.setdefault(k, {}).setdefault("instagram", []).append({"at": now, **vals})
    except Exception:
        traceback.print_exc()
    out_p.write_text(json.dumps(out, indent=2))

if __name__ == "__main__":
    main()
