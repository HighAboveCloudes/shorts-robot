"""Scheduled run: for each platform this time slot posts to, take the next script that platform hasn't had,
build it, post it, and remember it in data/posted.json. Platforms move through the queue independently,
so YouTube can post 3 a day while Instagram posts 2. Scheduled runs only post what slots.py says is due. One platform failing doesn't stop the other;
a failure makes the GitHub run go red, which emails you."""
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
    if (os.environ.get("GITHUB_EVENT_NAME") == "schedule" or os.environ.get("AUTO") == "true") and not dry:
        import slots
        platforms = slots.due_platforms(cfg, posted)  # re-checked here: another run may have just posted
    else:  # manual runs post everywhere, or only where the "only" input says
        only = [x.strip() for x in os.environ.get("ONLY", "").split(",") if x.strip()]
        platforms = [p for p in cfg["post_to"] if not only or p in only]
    print(f"Posting to: {platforms or 'nothing due'}")

    # scripts/queue first (a script with "post_on": "YYYY-MM-DD" only goes out on that day, ahead of the rest),
    # then scripts/backlog as a fallback
    queue = sorted((ROOT / "scripts" / "queue").glob("*.json")) + sorted((ROOT / "scripts" / "backlog").glob("*.json"))
    longs = sorted((ROOT / "scripts" / "long").glob("*.json"))  # 16:9 long videos, YouTube only
    today = datetime.now(timezone.utc).date().isoformat()
    dated = {q: json.loads(q.read_text()).get("post_on") for q in queue + longs}
    def pick(p):
        free = [q for q in (longs if p == "youtube_long" else queue) if not posted.get(q.stem, {}).get(p)]
        return next((q for q in free if dated[q] == today), None) or next((q for q in free if not dated[q]), None)
    plan = {}  # script path -> platforms to post it to
    for p in platforms:
        nxt = pick(p)
        if nxt is None:
            print(f"QUEUE EMPTY for {p}: no script waiting. Add more to scripts/queue.")
            continue
        plan.setdefault(nxt, []).append(p)
    if dry:  # a test run builds one video only
        pick = os.environ.get("SCRIPT", "").strip()
        if pick:
            name = pick.removesuffix('.json')
            plan = {ROOT / "scripts" / ("long" if name.startswith(("L-", "S-")) else "queue") / f"{name}.json": []}
        else:
            plan = dict(list(plan.items())[:1]) or ({queue[-1]: []} if queue else {})
    if not plan:
        return 1 if platforms else 0

    import build
    failed = False
    for path, plats in plan.items():
        sc = build.load_script(path); vid = sc["id"]
        if sc.get("style") == "long":
            import longform
            video = longform.build_long(str(path))
        else:
            video = build.build(str(path))
        if dry:
            print("Test run: video built, nothing posted."); continue
        rec = posted.setdefault(vid, {})
        for p in plats:
            try:
                if p in ("youtube", "youtube_long"):
                    import youtube
                    y = sc["youtube"]
                    chap = ROOT / "out" / "jobs" / vid / "chapters.txt"
                    desc = y["description"].replace("{chapters}", chap.read_text() if chap.exists() else "")
                    rec[p] = youtube.upload(str(video), y["title"], desc, y.get("tags", []), y.get("ai_realistic", False))
                    thumb = ROOT / "out" / f"{vid}.jpg"
                    if thumb.exists():
                        try:
                            youtube.set_thumbnail(rec[p], thumb); print("thumbnail set")
                        except Exception as e:
                            print("thumbnail not set (is the channel phone-verified?):", e)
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
        left = sum(1 for q in (longs if p == "youtube_long" else queue) if not posted.get(q.stem, {}).get(p))
        print(f"Scripts left for {p}: {left}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
