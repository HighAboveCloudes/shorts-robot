"""Sample frames of an illustrated (render: toon) long script without building the voice or the full video.
Usage: python src/toon_stills.py scripts/long/L-004.json 0,5,12   -> out/stills/scene-<i>.png"""
import json, sys, subprocess
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from build import ROOT, EDITOR, BROWSER
from longform import _release_files, toon_row, _remotion, closeups, _grain, _toon_thumbnail, short_cover, trailer_script
import shutil

sc = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
idx = [int(x) for x in sys.argv[2].split(",") if x.strip()] if len(sys.argv) > 2 and sys.argv[2].strip() else list(range(len(sc["scenes"])))
job = ROOT / "out" / "stills_job"; job.mkdir(parents=True, exist_ok=True)
out = ROOT / "out" / "stills"; out.mkdir(parents=True, exist_ok=True)
have = _release_files(sc["id"], job, "bg-")
rows, n_ch = [], 0
face = closeups(sc["scenes"])
_grain(job)
for k, i in enumerate(idx):
    s = sc["scenes"][i]
    rows.append({"s": k * 4.0, "e": k * 4.0 + 4.0, **toon_row(s, have)})
    if i in face:
        rows[-1]["cam"] = "face"
props = {"durationSec": len(rows) * 4.0, "voice": "", "words": [], "scenes": rows, "subs": False}
(job / "props.json").write_text(json.dumps(props))
for k, i in enumerate(idx):
    _remotion(["still", "src/index.ts", "LongToon", str(out / f"scene-{i:03d}.png"), f"--frame={k * 120 + 75}", f"--props={job/'props.json'}", f"--public-dir={job}"])
# the story's thumbnail and the covers of its Shorts, to judge them at phone size next to the frames
if sc.get("thumb"):
    t = _toon_thumbnail(sc, job, sc["id"], have)
    if t: shutil.copy(t, out / "thumb.jpg")
for q in sorted((ROOT / "scripts" / "queue").glob("*.json")):
    d = json.loads(q.read_text(encoding="utf-8"))
    if sc["id"] in (d.get("trailer_of"), d.get("clip_of")):
        c = short_cover(trailer_script(d), job, d["id"], have)
        if c: shutil.copy(c, out / f"cover-{d['id']}.jpg")
print("stills:", len(idx))
