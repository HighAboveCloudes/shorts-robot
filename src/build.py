"""Build one finished Short from a script file.
Usage: python src/build.py scripts/queue/day-001.json  ->  out/day-001.mp4"""
import json, os, shutil, subprocess, sys, time
from pathlib import Path
import soundfile as sf
import audio
import visuals

ROOT = Path(__file__).resolve().parent.parent
EDITOR = ROOT / "editor"
BROWSER = os.environ.get("REMOTION_BROWSER")  # optional: local headless chrome path

def loudness(path):
    """Bring the audio to -14 LUFS, the level Shorts and Reels play at."""
    tmp = Path(str(path) + ".tmp.mp4")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(path), "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(tmp)], check=True)
    tmp.replace(path)

def build(script_path):
    t0 = time.time()
    sc = json.loads(Path(script_path).read_text())
    vid = sc["id"]
    job = ROOT / "out" / "jobs" / vid
    shutil.rmtree(job, ignore_errors=True); job.mkdir(parents=True)

    voice, words, scene_times = audio.voice_track(sc["scenes"], voice=sc.get("voice", "am_onyx"), speed=sc.get("speed", 0.95),
                                                  lead=sc.get("lead", 0.25))
    duration = len(voice) / audio.SR + 0.8
    music = audio.music(duration, seed=sc.get("music_seed", 0))
    cuts = [s for s, _ in scene_times[1:]]
    sfx = [(audio.boom(), 0.0, 0.55)] + [(audio.whoosh(), c - 0.3, 0.35) for c in cuts]
    turn = sc.get("turn_scene")
    if turn is not None and 0 < turn < len(scene_times):
        sfx.append((audio.boom(), scene_times[turn][0] - 0.05, 0.5))
    mix = audio.mixdown(voice, music, sfx, duration)
    sf.write(job / "mix.wav", mix, audio.SR)

    scenes, used = [], set()
    for i, (s, e) in enumerate(scene_times):
        e = duration if i == len(scene_times) - 1 else scene_times[i + 1][0]
        bg = sc["scenes"][i].get("bg")
        if not bg:
            bg, _ = visuals.scene_background(sc["scenes"][i], i, job / "media", used)
            if bg: bg = {**bg, "src": str(Path(bg["src"]).relative_to(ROOT))}
        bg = bg or {"kind": "procedural", "palette": sc["scenes"][i].get("palette", i)}
        print(f"  scene {i + 1}: {bg['kind']}")
        if bg["kind"] in ("image", "video"):
            shutil.copy(ROOT / bg["src"], job / Path(bg["src"]).name)
            bg = {**bg, "src": Path(bg["src"]).name}
        scenes.append({"s": round(s if i else 0, 3), "e": round(e, 3), "bg": bg})
    props = {"durationSec": round(duration, 3), "series": sc["series"], "voice": "mix.wav", "music": "", "sfx": [],
             "words": words, "scenes": scenes}
    if sc.get("hook_text"):  # big headline on screen for the first scene, so muted scrollers get the hook too
        props["hook"] = {"text": sc["hook_text"], "until": round(scene_times[1][0] if len(scene_times) > 1 else 2.5, 3)}
    (job / "props.json").write_text(json.dumps(props))
    print(f"[{vid}] audio ready: {duration:.1f}s, {len(words)} words, {len(scenes)} scenes ({time.time()-t0:.0f}s)")

    out = ROOT / "out" / f"{vid}.mp4"
    cmd = ["npx", "remotion", "render", "src/index.ts", "Short", str(out), f"--props={job/'props.json'}",
           f"--public-dir={job}", "--codec=h264", "--crf=23", f"--concurrency={os.cpu_count() or 2}", "--log=error"]
    if BROWSER:
        cmd.append(f"--browser-executable={BROWSER}")
    subprocess.run(cmd, cwd=EDITOR, check=True)
    loudness(out)
    print(f"[{vid}] done -> {out} ({time.time()-t0:.0f}s total)")
    return out

if __name__ == "__main__":
    for p in sys.argv[1:]:
        build(p)
