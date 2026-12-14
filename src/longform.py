"""Build one long (8-12 minute) 16:9 documentary video from a script in scripts/long/.

Script shape: {"id", "style": "long", "series", "youtube": {title, description, tags},
  "scenes": [{"lines": [...], "footage": "stock search", "image_prompt": "...", "chapter": "Title",
              "card": {"big": "400,000", "small": "people", "red": true}}]}
A scene with "chapter" opens a new chapter (title card + whoosh, and the music starts a new build).
A scene with "card" shows a big text card instead of footage. Keep scenes to 1-3 lines (about 4-10 s)."""
import json, os, shutil, subprocess, sys, time
from pathlib import Path
import numpy as np
import soundfile as sf
import audio, visuals
from build import ROOT, EDITOR, BROWSER, loudness, load_script


def _clip_len(path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                             capture_output=True, text=True).stdout.strip()
        return float(out)
    except Exception:
        return 0.0


def _ai_clips(vid, job):
    """Only scenes with "clip_prompt" (or "use_clip": true) use them: the laptop model is good at people,
    weather and nature, but garbles logos, text and machines, so the script decides where a clip fits.
    Realistic AI clips made on the owner's laptop (ComfyUI + LTX-Video) are uploaded to the GitHub
    release "clips-<id>" as clip-<scene index>.mp4. Use them when they exist; otherwise fall back to stock/AI stills."""
    import urllib.request
    repo = os.environ.get("GITHUB_REPOSITORY", "HighAboveCloudes/shorts-robot")
    try:
        req = urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/tags/clips-{vid}")
        if os.environ.get("GITHUB_TOKEN"):   # logged-in calls avoid the 60-per-hour anonymous limit
            req.add_header("Authorization", f"Bearer {os.environ['GITHUB_TOKEN']}")
        with urllib.request.urlopen(req, timeout=30) as r:
            assets = json.loads(r.read()).get("assets", [])
    except Exception as e:
        print(f"[{vid}] no AI clips release ({e})"); return {}
    got = {}
    for a in assets:
        name = a["name"]
        kind = "clip" if name.startswith("clip-") and name.endswith(".mp4") else \
               "img" if name.startswith("img-") and name.endswith((".jpg", ".png")) else None
        if kind:
            try:
                idx = int(name.split("-", 1)[1].rsplit(".", 1)[0]); dest = job / name
                urllib.request.urlretrieve(a["browser_download_url"], dest)
                got.setdefault(kind, {})[idx] = name
            except Exception as e:
                print("clip download error:", name, e)
    print(f"[{vid}] laptop clips: {len(got.get('clip', {}))}, images: {len(got.get('img', {}))}")
    return got


def _thumbnail(sc, scenes, job, vid):
    """out/<id>.jpg from the script's "thumb": {"shot": scene index, "text": "2-4 WORDS", "accent": "WORD", "side": "left"}."""
    th = sc.get("thumb")
    if not th:
        return None
    try:
        bg = scenes[th.get("shot", 0)]["bg"]
        src = ""
        if bg.get("kind") == "image":
            src = bg["src"]
        elif bg.get("kind") == "video":
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "1.5", "-i", str(job / bg["src"]), "-frames:v", "1", str(job / "thumb_bg.jpg")], check=True)
            src = "thumb_bg.jpg"
        props = {"bg": src, "text": th["text"], "accent": th.get("accent", ""), "side": th.get("side", "left")}
        (job / "thumb.json").write_text(json.dumps(props))
        png = job / "thumb.png"; out = ROOT / "out" / f"{vid}.jpg"
        cmd = ["npx", "remotion", "still", "src/index.ts", "Thumb", str(png), f"--props={job/'thumb.json'}", f"--public-dir={job}", "--log=error"]
        if BROWSER: cmd.append(f"--browser-executable={BROWSER}")
        subprocess.run(cmd, cwd=EDITOR, check=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(png), "-q:v", "3", str(out)], check=True)
        print(f"[{vid}] thumbnail -> {out}")
        return out
    except Exception as e:
        print(f"[{vid}] thumbnail failed: {e}")
        return None


def build_long(script_path):
    t0 = time.time()
    sc = load_script(script_path); vid = sc["id"]
    if sc.get("trailer_of") or sc.get("clip_of"):   # trailer or clip Short cut from a long story
        sc = trailer_script(sc)
    job = ROOT / "out" / "jobs" / vid
    shutil.rmtree(job, ignore_errors=True); job.mkdir(parents=True)

    voice, words, scene_times, line_starts = audio.voice_track(sc["scenes"], voice=sc.get("voice", "am_onyx"),
                                                               speed=sc.get("speed", 1.0), lead=0.3, scene_gap=sc.get("scene_gap", 0.15),
                                                               sentence_gap=sc.get("sentence_gap", 0.3),
                                                               voices=sc.get("voices"))
    duration = len(voice) / audio.SR + 2.0
    print(f"[{vid}] voice ready: {duration/60:.1f} min ({time.time()-t0:.0f}s)")
    write_srt(words, ROOT / "out" / f"{vid}.srt")

    # music: one build per chapter, so the energy rises and resets with the story
    starts = [0.0] + [scene_times[i][0] for i, s in enumerate(sc["scenes"]) if s.get("chapter") and i > 0] + [duration]
    parts = []
    for k, (a, b) in enumerate(zip(starts, starts[1:])):
        gen = audio.music_warm if sc.get("music") == "warm" else audio.music
        parts.append(gen(max(4.0, b - a), seed=sc.get("music_seed", 0) + k))
    music = np.concatenate(parts)[: int(duration * audio.SR)] * 0.8
    soft = sc.get("sfx") == "soft"   # warm stories: no booms, quiet transitions
    sfx = [] if soft else [(audio.boom(), 0.0, 0.5)]
    for i, s in enumerate(sc["scenes"]):
        if s.get("chapter") or s.get("card"):
            sfx.append((audio.whoosh(), scene_times[i][0] - 0.3, 0.12 if soft else 0.35))
        if s.get("card", {}).get("red") and not soft:
            sfx.append((audio.boom(), scene_times[i][0], 0.35))
    extra = []
    if sc.get("soundscape", sc.get("music") == "warm"):   # film-style sound: docs/SOUND.md
        import soundscape as ss
        times = [(0.0 if i == 0 else scene_times[i][0], duration if i == len(scene_times) - 1 else scene_times[i + 1][0]) for i in range(len(scene_times))]
        vv = voice[np.abs(voice) > 0.01]; vrms = float(np.sqrt(np.mean(vv ** 2))) if len(vv) else 0.1
        menv = ss.music_envelope(sc["scenes"], times, duration)
        music = music[:len(menv)] * menv[:len(music)]
        extra = [(ss.ambience(sc["scenes"], times, duration, vrms, menv), 0.25), (ss.hits(sc["scenes"], times, duration, vrms), 0.0)]
        print(f"[{vid}] soundscape: ambience + {sum(1 for x in sc['scenes'] if x.get('music'))} music cues")
    mix = audio.mixdown(voice, music, sfx, duration, extra)
    sf.write(job / "mix.wav", mix, audio.SR)

    if sc.get("render") == "toon":  # painted laptop backgrounds + code-drawn cartoon characters
        return _build_toon(sc, job, vid, duration, scene_times, words, t0)
    if sc.get("render") == "stick":  # Shorts-style stick figures drawn in code, no footage or AI images
        return _build_stick(sc, job, vid, duration, scene_times, words, t0)

    clips = _ai_clips(vid, job)
    scenes, used, n_ch = [], set(), 0
    for i, s in enumerate(sc["scenes"]):
        st = 0.0 if i == 0 else scene_times[i][0]
        en = duration if i == len(scene_times) - 1 else scene_times[i + 1][0]
        bg = {"kind": "none"}
        cl, im = clips.get("clip", {}), clips.get("img", {})
        if not s.get("card") and i in cl and (s.get("clip_prompt") or s.get("use_clip") or s.get("animate")):
            L = _clip_len(job / cl[i])
            bg = {"kind": "video", "src": cl[i], "rate": round(max(0.5, min(1.0, L / max(0.1, en - st))), 3) if L else 1}
        elif not s.get("card") and i in im:
            bg = {"kind": "image", "src": im[i]}
        elif not s.get("card"):
            sp = dict(s)
            if sc.get("look") and sp.get("image_prompt"):
                sp["image_prompt"] = f"{sc['look']}, {sp['image_prompt']}"
            got, _ = visuals.scene_background(sp, i, job, used, wide=True)
            if got:
                bg = {"kind": got["kind"], "src": Path(got["src"]).name}
                if got["kind"] == "video":  # slow a short clip down so it fills the scene instead of freezing
                    L = _clip_len(got["src"])
                    if L: bg["rate"] = round(max(0.5, min(1.0, L / max(0.1, en - st))), 3)
        print(f"  scene {i + 1}: {bg['kind']}")
        row = {"s": round(st, 3), "e": round(en, 3), "bg": bg}
        if s.get("chapter"):
            n_ch += 1; row["chapter"] = {"n": n_ch, "title": s["chapter"]}
        if s.get("card"):
            row["card"] = s["card"]
        scenes.append(row)

    props = {"durationSec": round(duration, 3), "series": sc.get("series", ""), "voice": "mix.wav", "words": words, "scenes": scenes}
    (job / "props.json").write_text(json.dumps(props))
    out = ROOT / "out" / f"{vid}.mp4"
    cmd = ["npx", "remotion", "render", "src/index.ts", "Long", str(out), f"--props={job/'props.json'}",
           f"--public-dir={job}", "--codec=h264", "--crf=21", "--concurrency=100%", "--log=error",
           "--offthreadvideo-cache-size-in-bytes=1000000000"]
    if BROWSER:
        cmd.append(f"--browser-executable={BROWSER}")
    subprocess.run(cmd, cwd=EDITOR, check=True)
    loudness(out)
    _thumbnail(sc, scenes, job, vid)
    # chapter timestamps for the description (YouTube turns these into chapters; first must be 0:00)
    chapters = [(0.0, sc["scenes"][0].get("chapter") or "Intro")] + [
        (r["s"], r["chapter"]["title"]) for r in scenes[1:] if r.get("chapter")]
    (job / "chapters.txt").write_text("\n".join(f"{int(t // 60)}:{int(t % 60):02d} {name}" for t, name in chapters))
    print(f"[{vid}] done -> {out} ({time.time()-t0:.0f}s total)")
    return out


def _remotion(args):
    cmd = ["npx", "remotion", *args, "--log=error"]
    if BROWSER: cmd.append(f"--browser-executable={BROWSER}")
    subprocess.run(cmd, cwd=EDITOR, check=True)


def _stick_thumbnail(sc, job, vid):
    """out/<id>.jpg: one drawn stick scene (script "thumb": {"visual": {...}, "text": "...", "side": "right"}) under Thumb's big text."""
    th = sc.get("thumb")
    if not th:
        return None
    try:
        still = {"durationSec": 5, "series": "", "voice": "", "words": [], "scenes": [{"s": 0, "e": 5, "visual": th["visual"]}]}
        (job / "thumb_scene.json").write_text(json.dumps(still))
        _remotion(["still", "src/index.ts", "LongStickStill", str(job / "thumb_bg.png"), f"--props={job/'thumb_scene.json'}", f"--public-dir={job}"])
        props = {"bg": "thumb_bg.png", "text": th["text"], "accent": th.get("accent", ""), "side": th.get("side", "left")}
        (job / "thumb.json").write_text(json.dumps(props))
        png = job / "thumb.png"; out = ROOT / "out" / f"{vid}.jpg"
        _remotion(["still", "src/index.ts", "Thumb", str(png), f"--props={job/'thumb.json'}", f"--public-dir={job}"])
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(png), "-q:v", "3", str(out)], check=True)
        print(f"[{vid}] thumbnail -> {out}")
        return out
    except Exception as e:
        print(f"[{vid}] thumbnail failed: {e}")
        return None


def _build_stick(sc, job, vid, duration, scene_times, words, t0):
    scenes, n_ch = [], 0
    for i, s in enumerate(sc["scenes"]):
        st = 0.0 if i == 0 else scene_times[i][0]
        en = duration if i == len(scene_times) - 1 else scene_times[i + 1][0]
        row = {"s": round(st, 3), "e": round(en, 3)}
        if s.get("visual"): row["visual"] = s["visual"]
        if s.get("card"): row["card"] = s["card"]
        if s.get("chapter"):
            n_ch += 1; row["chapter"] = {"n": n_ch, "title": s["chapter"]}
        scenes.append(row)
    props = {"durationSec": round(duration, 3), "series": sc.get("series", ""), "voice": "mix.wav", "words": words,
             "scenes": scenes, "fadeIn": sc.get("fade_in", 0)}
    (job / "props.json").write_text(json.dumps(props))
    out = ROOT / "out" / f"{vid}.mp4"
    _remotion(["render", "src/index.ts", "LongStick", str(out), f"--props={job/'props.json'}", f"--public-dir={job}",
               "--codec=h264", "--crf=21", "--concurrency=100%"])
    loudness(out)
    _stick_thumbnail(sc, job, vid)
    chapters = [(0.0, sc.get("first_chapter") or "Intro")] + [(r["s"], r["chapter"]["title"]) for r in scenes[1:] if r.get("chapter")]
    (job / "chapters.txt").write_text("\n".join(f"{int(t // 60)}:{int(t % 60):02d} {name}" for t, name in chapters))
    print(f"[{vid}] done -> {out} ({time.time()-t0:.0f}s total)")
    return out


LIGHT = {}   # background file name -> light multipliers for the drawn characters (see _light)


def _light(path):
    """How to light the drawn characters so they belong in this picture: per-channel multipliers from its mean
    colour (darker and bluer at night, warmer at sunset, untouched in daylight). Docs: STORY.md (characters)."""
    try:
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-vf", "scale=1:1:flags=area", "-f", "rawvideo",
                              "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout[:3]
        r, g, b = (x / 255 for x in raw)
    except Exception:
        return None
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    br = min(1.0, 0.66 + 0.62 * lum)
    return [round(br * (0.78 + 0.22 * min(1.25, max(0.8, c / max(lum, 0.05)))), 3) for c in (r, g, b)]


def _grain(job):
    """A fixed film-grain tile laid over every frame, so painted backgrounds and drawn characters read as one picture."""
    if not (job / "grain.png").exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=512x512", "-vf", "noise=alls=40:allf=u",
                        "-frames:v", "1", str(job / "grain.png")], check=False)


CLOSE_POSES = {"stand", "walk", "wade", "point", "wave", "holdhead", "reach", "graduate", "panic", "sit", "kneel", "sitground", "fish"}


def closeups(src):
    """Shot variety: inside a run of scenes on the same background, every second scene cuts to a close-up of the lead
    character (cam "face", LongToon). Plain push-ins (in, slow, out) may be replaced; deliberate moves (shake, pans) stay.
    Returns the scene indexes."""
    out, run = set(), 0
    for i, s in enumerate(src):
        run = run + 1 if i > 0 and s.get("bg") and s.get("bg") == src[i - 1].get("bg") else 0
        ok = s.get("cam") in (None, "in", "slow", "out") and not any(s.get(k) for k in ("visual", "map", "card")) and any(
            (g.get("pose") or "stand") in CLOSE_POSES and g.get("face") != "sleep" and not g.get("dim") for g in s.get("figs") or [])
        if ok and run % 2 == 1:
            out.add(i)
    return out


def _release_files(vid, job, prefix, want=None):
    """Download release clips-<id> assets whose name starts with prefix (and is in want, if given) into job/.
    Retries: many parallel renders can get a 403/429 from GitHub's download servers. Returns the names."""
    import urllib.request
    repo = os.environ.get("GITHUB_REPOSITORY", "HighAboveCloudes/shorts-robot")
    req = urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/tags/clips-{vid}")
    if os.environ.get("GITHUB_TOKEN"):   # logged-in calls avoid the 60-per-hour anonymous limit
        req.add_header("Authorization", f"Bearer {os.environ['GITHUB_TOKEN']}")
    with urllib.request.urlopen(req, timeout=30) as r:
        assets = json.loads(r.read()).get("assets", [])
    got = set()
    for a in assets:
        if a["name"].startswith(prefix) and (want is None or a["name"] in want):
            for i in range(5):
                try:
                    urllib.request.urlretrieve(a["browser_download_url"], job / a["name"]); break
                except Exception as e:
                    if i == 4: raise
                    print(f"[{vid}] download retry {a['name']}: {e}"); time.sleep(5 * 2 ** i)
            got.add(a["name"])
            if a["name"].startswith("bg-"):
                LIGHT[a["name"]] = _light(job / a["name"])
    print(f"[{vid}] release files ({prefix}*): {len(got)}")
    return got


TOON_KEYS = ("figs", "fx", "cam", "day", "map", "visual", "card", "seats", "canoe", "rope", "raft", "cat")


def toon_row(s, have):
    row = {k: s[k] for k in TOON_KEYS if s.get(k) is not None}
    if s.get("bg"):
        name = f"bg-{s['bg']}.jpg"
        if name not in have: raise SystemExit(f"missing background {name} in release")
        row["bg"] = name
        if LIGHT.get(name):
            row["light"] = LIGHT[name]
    return row


def _toon_thumbnail(sc, job, vid, have):
    th = sc.get("thumb")
    if not th:
        return None
    try:
        png = job / "thumb.png"; out = ROOT / "out" / f"{vid}.jpg"
        if th.get("hero"):   # v2 (docs/GROWTH.md §5): the lead in close-up with a readable emotion, 2-4 huge words
            bg = f"bg-{th.get('poster_bg') or th['scene']['bg']}.jpg"
            if bg not in have: raise SystemExit(f"missing background {bg} in release")
            props = {"bg": bg, "hero": th["hero"], "text": th["text"], "accent": th.get("accent", ""), "side": th.get("side", "left"),
                     "light": LIGHT.get(bg), **{k: th[k] for k in ("bgz", "bgf", "bgt") if k in th}}
            (job / "thumb.json").write_text(json.dumps(props))
            _remotion(["still", "src/index.ts", "ThumbToon", str(png), f"--props={job/'thumb.json'}", f"--public-dir={job}"])
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(png), "-q:v", "3", str(out)], check=True)
            print(f"[{vid}] thumbnail v2 -> {out}")
            return out
        still = {"durationSec": 5, "voice": "", "words": [], "subs": False, "scenes": [{"s": 0, "e": 5, "cam": "none", **toon_row(th["scene"], have)}]}
        (job / "thumb_scene.json").write_text(json.dumps(still))
        _remotion(["still", "src/index.ts", "LongToon", str(job / "thumb_bg.png"), "--frame=20", f"--props={job/'thumb_scene.json'}", f"--public-dir={job}"])
        props = {"bg": "thumb_bg.png", "text": th["text"], "accent": th.get("accent", ""), "side": th.get("side", "left")}
        (job / "thumb.json").write_text(json.dumps(props))
        _remotion(["still", "src/index.ts", "Thumb", str(png), f"--props={job/'thumb.json'}", f"--public-dir={job}"])
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(png), "-q:v", "3", str(out)], check=True)
        print(f"[{vid}] thumbnail -> {out}")
        return out
    except (Exception, SystemExit) as e:
        print(f"[{vid}] thumbnail failed: {e}")
        return None


def short_cover(sc, job, vid, have):
    """out/<id>.jpg: the custom thumbnail of a Short (ShortCover, 1080x1920; docs/GROWTH.md §5). The script's "cover":
    {"text": "2-4 WORDS", "accent": "WORD", "hero": {fig overrides, e.g. "face": "shock", "pose": "panic"}, "bg": key};
    by default the lead of the opening scene, its background and the hook."""
    cv = sc.get("cover") or {}
    try:
        first = sc["scenes"][0]
        figs = [g for g in first.get("figs") or [] if not g.get("dim")]
        lead = max(figs, key=lambda g: g.get("size", 1)) if figs else {"who": "man", "x": 960}
        who = (cv.get("hero") or {}).get("who") or lead.get("who")   # looks come from the same person in the scene; props only when the cover asks
        hero = {k: v for k, v in lead.items() if k in ("face", "glasses", "torn", "hurt", "parka", "pack", "old")} if lead.get("who") == who else {}
        hero["who"] = who
        hero.update(cv.get("hero") or {})
        if hero.get("pose") not in ("stand", "panic", "point", "wave", "holdhead", "reach", "kneel"):
            hero["pose"] = "panic" if hero.get("face") in ("scared", "shock") else "stand"
        hero.update({"x": 0, "y": 0})
        bg = f"bg-{cv['bg']}.jpg" if cv.get("bg") else (first.get("bg") and f"bg-{first['bg']}.jpg")
        if bg and bg not in have: raise SystemExit(f"missing background {bg} in release")
        text = cv.get("text") or sc.get("hook", "")
        props = {"bg": bg or "", "hero": hero, "text": text, "accent": cv.get("accent") or text.split()[-1], "light": LIGHT.get(bg),
                 "bgx": cv.get("bgx", 50 if cv.get("bg") else round(100 * lead.get("x", 960) / 1920, 1)), "pos": cv.get("pos", "center"), "size": cv.get("size", "close")}
        (job / "cover.json").write_text(json.dumps(props))
        png = job / "cover.png"; out = ROOT / "out" / f"{vid}.jpg"
        _remotion(["still", "src/index.ts", "ShortCover", str(png), f"--props={job/'cover.json'}", f"--public-dir={job}"])
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(png), "-q:v", "3", str(out)], check=True)
        print(f"[{vid}] Shorts cover -> {out}")
        return out
    except (Exception, SystemExit) as e:
        print(f"[{vid}] Shorts cover failed: {e}")
        return None


def make_cover(sc, vid):
    """Only the thumbnail of a script (src/covers.py): the Shorts cover of a trailer or clip, the thumbnail of a long video."""
    if sc.get("trailer_of") or sc.get("clip_of"):
        sc = trailer_script(sc)
    (ROOT / "out").mkdir(exist_ok=True)
    job = ROOT / "out" / f"cover_{vid}"; job.mkdir(parents=True, exist_ok=True)
    th = sc.get("thumb") or {}
    keys = [s.get("bg") for s in sc["scenes"][:1]] + [(sc.get("cover") or {}).get("bg"), (th.get("scene") or {}).get("bg"), th.get("poster_bg")]
    have = _release_files(sc.get("bg_from", vid), job, "bg-", {f"bg-{k}.jpg" for k in keys if k})
    return short_cover(sc, job, vid, have) if sc.get("vertical") else _toon_thumbnail(sc, job, vid, have)


def trailer_script(t):
    """A trailer Short (docs/YOUTUBE.md): scenes [from, to) of a long toon script, plus one spoken call to action,
    rendered vertically (TrailerToon) with the hook on top and big captions."""
    src = t.get("trailer_of") or t["clip_of"]   # clip_of: a moment Short from a posted long (docs/GROWTH.md)
    p = json.loads((ROOT / "scripts" / "long" / f"{src}.json").read_text(encoding="utf-8"))
    scenes = [dict(x) for a, b in (t.get("ranges") or [[t["from"], t["to"]]]) for x in p["scenes"][a:b]]
    for x in scenes:   # chapter titles and big chapter cards belong to the long video, not to a 60 s Short
        x.pop("chapter", None); x.pop("card", None); x.pop("day", None)   # the DAY badge would be cut off by the 1:1 window
    last = None
    for x in scenes:   # a scene that was only a card would go black in a Short (a swipe): keep the last picture on screen
        if not any(x.get(k) for k in ("bg", "visual", "map")) and last:
            x.update({k: v for k, v in last.items() if k in ("bg", "figs", "fx", "seats", "rope", "raft", "canoe", "cat")})
        if x.get("bg"): last = x
    if t.get("start_lines"):   # cold open: the hook spoken in second one over the most dramatic frame
        base = p["thumb"]["scene"]   # trailers open on the thumbnail scene, clips on their own first moment
        first = p["scenes"][t["open_from"]] if "open_from" in t else (scenes[0] if scenes else {})   # open_from: a stronger frame from the long video
        if t.get("clip_of") and first.get("bg"):
            base = {k: v for k, v in first.items() if k not in ("lines", "music", "day", "visual", "card", "map", "chapter")}
        scenes.insert(0, {**base, "lines": t["start_lines"], "music": "on", "cam": "in"})
    if scenes and not scenes[0].get("music"): scenes[0]["music"] = "on"
    end = dict(t.get("end_scene") or {"bg": p["thumb"]["scene"]["bg"], "figs": p["thumb"]["scene"].get("figs", [])})
    end.update({"lines": t["end_lines"], "music": "swell", "cam": "in"})
    out = {k: v for k, v in p.items() if k not in ("scenes", "thumb", "youtube", "post_on")}
    out.update({"id": t["id"], "scenes": scenes + [end], "vertical": True, "hook": t["hook"], "bg_from": p["id"],
                "fade_in": 0.2, "youtube": t["youtube"], "trailer_of": t.get("trailer_of"), "clip_of": t.get("clip_of"), "cover": t.get("cover")})
    return out


def _build_toon(sc, job, vid, duration, scene_times, words, t0):
    th = sc.get("thumb") or {}
    want = {f"bg-{s['bg']}.jpg" for s in sc["scenes"] + [th.get("scene") or {}] if s.get("bg")}
    want |= {f"bg-{k}.jpg" for k in (th.get("poster_bg"), (sc.get("cover") or {}).get("bg")) if k}
    have = _release_files(sc.get("bg_from", vid), job, "bg-", want)   # only the backgrounds this video uses
    scenes, n_ch = [], 0
    for i, s in enumerate(sc["scenes"]):
        st = 0.0 if i == 0 else scene_times[i][0]
        en = duration if i == len(scene_times) - 1 else scene_times[i + 1][0]
        row = {"s": round(st, 3), "e": round(en, 3), **toon_row(s, have)}
        if s.get("chapter"):
            n_ch += 1; row["chapter"] = {"n": n_ch, "title": s["chapter"]}
        scenes.append(row)
    for i in closeups(sc["scenes"]):
        scenes[i]["cam"] = "face"
    _grain(job)
    props = {"durationSec": round(duration, 3), "voice": "mix.wav", "words": words, "scenes": scenes, "fadeIn": sc.get("fade_in", 0)}
    out = ROOT / "out" / f"{vid}.mp4"
    if sc.get("vertical"):
        props.update(hook=sc.get("hook", ""), cta=sc.get("cta", "FULL STORY ON OUR CHANNEL"))
        (job / "props.json").write_text(json.dumps(props))
        _remotion(["render", "src/index.ts", "TrailerToon", str(out), f"--props={job/'props.json'}", f"--public-dir={job}",
                   "--codec=h264", "--crf=19", "--concurrency=100%"])
        loudness(out)
        short_cover(sc, job, vid, have)
        print(f"[{vid}] trailer done -> {out} ({duration:.0f}s video, {time.time()-t0:.0f}s total)")
        return out
    (job / "props.json").write_text(json.dumps(props))
    _remotion(["render", "src/index.ts", "LongToon", str(out), f"--props={job/'props.json'}", f"--public-dir={job}",
               "--codec=h264", "--crf=20", "--concurrency=100%"])
    loudness(out)
    _toon_thumbnail(sc, job, vid, have)
    chapters = [(0.0, sc.get("first_chapter") or "Intro")] + [(r["s"], r["chapter"]["title"]) for r in scenes[1:] if r.get("chapter")]
    (job / "chapters.txt").write_text("\n".join(f"{int(t // 60)}:{int(t % 60):02d} {name}" for t, name in chapters))
    print(f"[{vid}] done -> {out} ({time.time()-t0:.0f}s total)")
    return out



def write_srt(words, path):
    """Exact captions from the narration timings, uploaded to YouTube with the video (docs/YOUTUBE.md)."""
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    cues, cur = [], []
    for i, w in enumerate(words):
        cur.append(w); nx = words[i + 1] if i + 1 < len(words) else None
        text = " ".join(x["t"] for x in cur)
        if not nx or len(cur) >= 8 or len(text) > 38 or text[-1] in ".!?" or nx["s"] - w["e"] > 0.6:
            cues.append(cur); cur = []
    ends = [min(c[-1]["e"] + 0.15, cues[k + 1][0]["s"] - 0.02) if k + 1 < len(cues) else c[-1]["e"] + 0.15 for k, c in enumerate(cues)]
    path.write_text("\n".join(f"{k + 1}\n{ts(c[0]['s'])} --> {ts(ends[k])}\n{' '.join(x['t'] for x in c)}\n" for k, c in enumerate(cues)), encoding="utf-8")


if __name__ == "__main__":
    for p in sys.argv[1:]:
        build_long(p)
