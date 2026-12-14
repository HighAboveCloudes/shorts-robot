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


def publish_youtube(p, sc, vid, video, rules, rec):
    """Upload with the full checklist from docs/YOUTUBE.md: right category, scheduled publish after HD processing,
    thumbnail, exact captions, playlist, description footer, first comment."""
    import youtube
    from datetime import timedelta
    y = sc["youtube"]
    kind = "L-" if vid.startswith("L-") else "S-" if vid.startswith("S-") else "short"
    chap = ROOT / "out" / "jobs" / vid / "chapters.txt"
    desc = y["description"].replace("{chapters}", chap.read_text() if chap.exists() else "").rstrip()
    posted = json.loads(LOG.read_text()) if LOG.exists() else {}
    def url(other):   # link to another of our videos, once it is posted
        r = posted.get(other or "", {}); v = r.get("youtube_long") or r.get("youtube")
        return f"https://www.youtube.com/watch?v={v}" if v else ""
    desc = desc.replace("{next}", url(y.get("next"))).replace("{long}", url(sc.get("trailer_of") or sc.get("clip_of")))
    desc = "\n".join(l for l in desc.split("\n") if not l.rstrip().endswith(":") or not l.strip())
    pl_id = None
    pl = rules.get("playlists", {}).get(kind)
    if pl:
        try: pl_id = youtube.playlist(*pl)
        except Exception as e: print("playlist lookup failed:", e)
    if rules.get("footer"):
        try: handle = youtube.channel_handle()
        except Exception: handle = ""
        desc += rules["footer"].format(playlist=f"https://www.youtube.com/playlist?list={pl_id}" if pl_id else "",
                                       subscribe=f"https://www.youtube.com/{handle}?sub_confirmation=1" if handle else "")
        desc = "\n".join(l for l in desc.split("\n") if not (l.startswith(("\u25b6", "\U0001f514")) and l.rstrip().endswith(":")))
    delay = rules.get("publish_delay_min", {}).get(p, 0)
    at = (datetime.now(timezone.utc) + timedelta(minutes=delay)).strftime("%Y-%m-%dT%H:%M:%SZ") if delay else None
    long_at = posted.get(sc.get("trailer_of") or "", {}).get("public_at")   # trailers go public with their long video
    if long_at and long_at > (datetime.now(timezone.utc) + timedelta(minutes=15)).strftime("%Y-%m-%dT%H:%M:%SZ"):
        at = long_at
    cat = y.get("category") or rules.get("category", {}).get(kind, "22")
    vid_id = youtube.upload(str(video), y["title"], desc, y.get("tags", []), y.get("ai_realistic", False), category=cat, publish_at=at)
    print(f"uploaded {vid_id} (category {cat}, public at {at or 'now'})")
    rec["public_at"] = at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    steps = []
    thumb = ROOT / "out" / f"{vid}.jpg"
    if thumb.exists():   # a Short takes its custom cover only after YouTube has processed it (thumbnails.set docs)
        steps.append(("thumbnail", (lambda: (youtube.wait_processed(vid_id), youtube.set_thumbnail(vid_id, thumb))) if kind == "short"
                      else (lambda: youtube.set_thumbnail(vid_id, thumb))))
    srt = ROOT / "out" / f"{vid}.srt"
    if srt.exists(): steps.append(("captions", lambda: youtube.add_captions(vid_id, srt)))
    if pl_id: steps.append(("playlist", lambda: youtube.add_to_playlist(pl_id, vid_id)))
    text = y.get("comment") or rules.get("comment", {}).get(kind)
    if text: steps.append(("comment", lambda: youtube.comment(vid_id, text)))
    rec.pop("comment_pending", None)
    for name, fn in steps:   # each extra is optional: a failure is logged, the upload still counts
        try: fn(); print(f"{name} set")
        except Exception as e:
            print(f"{name} not set:", str(e)[:300])
            if name == "comment" and "authentication scopes" not in str(e).lower():   # private until publishAt: retry next run
                rec["comment_pending"] = {"id": vid_id, "text": text}
    return vid_id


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
    if not dry:   # first comments that waited for their video to go public
        for k, r in posted.items():
            pend = r.get("comment_pending")
            if pend:
                try:
                    import youtube; youtube.comment(pend["id"], pend["text"]); r.pop("comment_pending"); print("pending comment posted on", k)
                except Exception as e:
                    print("pending comment still waiting:", k, str(e)[:200])
        LOG.write_text(json.dumps(posted, indent=2))

    # scripts/queue first (a script with "post_on": "YYYY-MM-DD" only goes out on that day, ahead of the rest),
    # then scripts/backlog as a fallback
    queue = sorted((ROOT / "scripts" / "queue").glob("*.json")) + sorted((ROOT / "scripts" / "backlog").glob("*.json"))
    longs = sorted((ROOT / "scripts" / "long").glob("*.json"))  # 16:9 long videos, YouTube only
    today = datetime.now(timezone.utc).date().isoformat()
    dated = {q: json.loads(q.read_text()).get("post_on") for q in queue + longs}
    trailer_of = {q: json.loads(q.read_text()).get("trailer_of") for q in queue}
    # Trailer Shorts post in the same run as their long video (docs/STORY.md). On their own they wait
    # until the long is posted (then they are first in line, in case the joint run missed them).
    waiting = [q for q in queue if trailer_of[q] and not posted.get(trailer_of[q], {}).get("youtube_long")]
    ready = [q for q in queue if trailer_of[q] and q not in waiting]
    queue = ready + [q for q in queue if not trailer_of[q]]
    # Clip Shorts (clip_of) are moments from a long story: never before their long is posted, and their
    # post_on means "not before" (a missed day catches up), so they go out one a day after the long.
    clip_of = {q: json.loads(q.read_text()).get("clip_of") for q in queue}
    def due(q):
        c = clip_of.get(q)
        return not c or bool(posted.get(c, {}).get("youtube_long") and (dated[q] or "") <= today)
    def pick(p):
        free = [q for q in (longs if p == "youtube_long" else queue) if not posted.get(q.stem, {}).get(p) and due(q)]
        return (next((q for q in free if q in ready), None) or next((q for q in free if dated[q] == today), None)
                or next((q for q in free if clip_of.get(q) and dated[q] and dated[q] < today), None)
                or next((q for q in free if not dated[q]), None))
    plan = {}  # script path -> platforms to post it to
    empty = []
    for p in platforms:
        nxt = pick(p)
        if nxt is None:
            import slots
            if p == "youtube_long" or slots.has_work(posted, p):   # long days are every other day; clips wait for their date or their long
                print(f"Nothing due for {p} right now (scripts are waiting for their date or their long video).")
            else:
                print(f"QUEUE EMPTY for {p}: no script waiting. Add more to scripts/queue.")
                empty.append(p)
            continue
        plan.setdefault(nxt, []).append(p)
    for path, plats in list(plan.items()):
        if "youtube_long" in plats:
            t = next((q for q in waiting if trailer_of[q] == path.stem and not posted.get(q.stem, {}).get("youtube")), None)
            if t: plan[t] = ["youtube"]; print(f"trailer {t.stem} goes with {path.stem}")
    pick_id = os.environ.get("SCRIPT", "").strip().removesuffix(".json")
    if pick_id and not dry:   # manual real run of one named script (e.g. post a trailer now)
        hit = [q for q in queue + longs + waiting if q.stem == pick_id]
        if not hit: print("no script", pick_id); return 1
        plan = {hit[0]: ["youtube_long" if hit[0] in longs else "youtube"]}
    if dry:  # a test run builds one video only
        pick = os.environ.get("SCRIPT", "").strip()
        if pick:
            name = pick.removesuffix('.json')
            plan = {ROOT / "scripts" / ("long" if name.startswith(("L-", "S-")) else "queue") / f"{name}.json": []}
        else:
            plan = dict(list(plan.items())[:1]) or ({queue[-1]: []} if queue else {})
    if not plan:
        return 1 if empty else 0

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
                    rec[p] = publish_youtube(p, sc, vid, video, cfg.get("youtube_rules", {}), rec)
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
