"""Make (and optionally set) custom thumbnails for videos already on YouTube: Shorts covers (ShortCover) and
long-video thumbnails (ThumbToon). Docs: GROWTH.md §5.
Usage: python src/covers.py T-L004,C-L004a,L-004            -> renders out/<id>.jpg only (review)
       python src/covers.py T-L004,C-L004a,L-004 apply      -> also sets them on YouTube; the old thumbnail is kept as out/old-<id>.jpg
The YouTube id is read from data/posted.json."""
import json, os, sys, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
import longform

def script(i):
    for d in ("queue", "long", "shelved", "backlog"):
        p = ROOT / "scripts" / d / f"{i}.json"
        if p.exists():
            return json.loads(p.read_text(encoding="utf-8"))
    raise SystemExit(f"no script {i}")

ids = [x.strip() for x in sys.argv[1].split(",") if x.strip()]
apply = len(sys.argv) > 2 and sys.argv[2] == "apply"
posted = json.loads((ROOT / "data" / "posted.json").read_text())
bad = 0
for i in ids:
    img = longform.make_cover(script(i), i)
    if not img:
        bad += 1; continue
    if not apply:
        continue
    import youtube
    from net import request
    rec = posted.get(i, {})
    yt = rec.get("youtube_long") if i.startswith(("L-", "S-")) else rec.get("youtube")
    if not yt:
        print(f"{i}: not on YouTube yet, nothing set"); continue
    try:
        sn = request("GET", "https://www.googleapis.com/youtube/v3/videos", headers=youtube._auth(),
                     params={"part": "snippet", "id": yt})["items"][0]["snippet"]["thumbnails"]
        old = (sn.get("maxres") or sn.get("standard") or sn.get("high") or {}).get("url")
        if old:
            urllib.request.urlretrieve(old, ROOT / "out" / f"old-{i}.jpg")
    except Exception as e:
        print(f"{i}: old thumbnail not saved: {e}")
    youtube.set_thumbnail(yt, img)
    print(f"{i}: thumbnail set on {yt}")
if apply and os.environ.get("RETITLE"):   # "T-L004=New title;C-L004a=Other title": fix titles in the same run
    import rebrand
    for pair in os.environ["RETITLE"].split(";"):
        i, _, title = pair.partition("=")
        rec = posted.get(i.strip(), {})
        yt = rec.get("youtube_long") or rec.get("youtube")
        if yt and title.strip():
            rebrand.retitle(yt, title.strip(), "")
sys.exit(1 if bad else 0)
