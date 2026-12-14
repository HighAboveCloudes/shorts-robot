"""Add the extras an upload missed (exact captions, first comment) to a video that is already on YouTube.
Usage: python src/backfill.py <script id>   (the YouTube id is read from data/posted.json)
Captions are rebuilt from the same voice track the video used (the voice engine is deterministic)."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
import audio, youtube, longform
from build import load_script

vid = sys.argv[1]
posted = json.loads((ROOT / "data" / "posted.json").read_text())
r = posted[vid]; yt = r.get("youtube_long") or r.get("youtube")
path = next(p for p in [ROOT / "scripts" / d / f"{vid}.json" for d in ("long", "queue", "backlog")] if p.exists())
sc = load_script(path)
if sc.get("trailer_of") or sc.get("clip_of"): sc = longform.trailer_script(sc)
_, words, _, _ = audio.voice_track(sc["scenes"], voice=sc.get("voice", "am_onyx"), speed=sc.get("speed", 1.0), lead=0.3,
                                   scene_gap=sc.get("scene_gap", 0.15), sentence_gap=sc.get("sentence_gap", 0.3), voices=sc.get("voices"))
srt = ROOT / "out" / f"{vid}.srt"; srt.parent.mkdir(exist_ok=True)
longform.write_srt(words, srt)
youtube.add_captions(yt, srt); print("captions set on", yt)
text = sc.get("youtube", {}).get("comment")
if text: youtube.comment(yt, text); print("comment posted on", yt)
