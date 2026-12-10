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

def _fill(obj, values):
    if isinstance(obj, str):
        for k, v in values.items():
            obj = obj.replace("{" + k + "}", str(v))
        return obj
    if isinstance(obj, list):
        return [_fill(x, values) for x in obj]
    if isinstance(obj, dict):
        return {k: _fill(v, values) for k, v in obj.items()}
    return obj

def load_script(script_path, now=None):
    """Read a script and fill date placeholders: {days_left} (days until Jan 1), {year}, {next_year}."""
    from datetime import datetime, timezone, date
    now = now or datetime.now(timezone.utc)
    nxt = date(now.year + 1, 1, 1)
    values = {"days_left": (nxt - now.date()).days, "year": now.year, "next_year": now.year + 1}
    return _fill(json.loads(Path(script_path).read_text()), values)

def _render_explainer(sc, job, vid, duration, scene_times, line_starts, t0):
    """Black-stage animated style: no downloads, the headline is the caption."""
    scenes, k = [], 0
    for i, (s, _) in enumerate(scene_times):
        e = duration if i == len(scene_times) - 1 else scene_times[i + 1][0]
        spoken = sc["scenes"][i]["lines"]
        starts = line_starts[k:k + len(spoken)]; k += len(spoken)
        shown = sc["scenes"][i].get("text")
        if shown:  # on-screen words differ from the spoken ones: show them line by line across the scene
            shown = [shown] if isinstance(shown, str) else shown
            lines = [{"text": x, "s": round(starts[min(j, len(starts) - 1)], 3)} for j, x in enumerate(shown)]
        else:
            lines = [{"text": x, "s": round(st, 3)} for x, st in zip(spoken, starts)]
        if i == 0:
            lines = [{**l, "s": min(l["s"], 0.0)} if j == 0 else l for j, l in enumerate(lines)]
        scenes.append({"s": round(s if i else 0, 3), "e": round(e, 3), "lines": lines, "visual": sc["scenes"][i].get("visual")})
    props = {"durationSec": round(duration, 3), "series": sc["series"], "voice": "mix.wav", "scenes": scenes}
    (job / "props.json").write_text(json.dumps(props))
    print(f"[{vid}] explainer audio ready: {duration:.1f}s, {len(scenes)} scenes ({time.time()-t0:.0f}s)")
    out = ROOT / "out" / f"{vid}.mp4"
    cmd = ["npx", "remotion", "render", "src/index.ts", "Explainer", str(out), f"--props={job/'props.json'}",
           f"--public-dir={job}", "--codec=h264", "--crf=20", f"--concurrency={os.cpu_count() or 2}", "--log=error"]
    if BROWSER:
        cmd.append(f"--browser-executable={BROWSER}")
    subprocess.run(cmd, cwd=EDITOR, check=True)
    loudness(out)
    print(f"[{vid}] done -> {out} ({time.time()-t0:.0f}s total)")
    return out

def build(script_path):
    t0 = time.time()
    sc = load_script(script_path)
    vid = sc["id"]
    job = ROOT / "out" / "jobs" / vid
    shutil.rmtree(job, ignore_errors=True); job.mkdir(parents=True)

    voice, words, scene_times, line_starts = audio.voice_track(sc["scenes"], voice=sc.get("voice", "am_onyx"),
                                                               speed=sc.get("speed", 1.0), lead=sc.get("lead", 0.1))
    duration = len(voice) / audio.SR + 0.5
    music = audio.music(duration, seed=sc.get("music_seed", 0))
    cuts = [s for s, _ in scene_times[1:]]
    sfx = [(audio.boom(), 0.0, 0.55)] + [(audio.whoosh(), c - 0.3, 0.35) for c in cuts]
    turn = sc.get("turn_scene")
    if turn is not None and 0 < turn < len(scene_times):
        sfx.append((audio.boom(), scene_times[turn][0] - 0.05, 0.5))
    # a punchy hit under every emphasised word, unless a whoosh/boom is already right there
    busy = [at for _, at, _ in sfx]
    for w in words:
        if w["emph"] and all(abs(w["s"] - b) > 0.45 for b in busy):
            sfx.append((audio.hit(), w["s"] - 0.02, 0.45)); busy.append(w["s"])
    mix = audio.mixdown(voice, music, sfx, duration)
    sf.write(job / "mix.wav", mix, audio.SR)

    if sc.get("style") == "explainer":
        return _render_explainer(sc, job, vid, duration, scene_times, line_starts, t0)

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
             "words": words, "scenes": scenes,
             # jump-cut zoom on every new line that isn't already a scene cut
             "beats": [b for b in line_starts if all(abs(b - sc_["s"]) > 0.3 for sc_ in scenes)]}
    if sc.get("hook_text"):  # big headline on screen for the first scene, so muted scrollers get the hook too
        until = scene_times[1][0] if len(scene_times) > 1 else 2.5
        big = line_starts[1] if len(line_starts) > 1 else until
        props["hook"] = {"text": sc["hook_text"], "until": round(until, 3), "big": round(min(max(big, 1.2), until), 3)}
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
