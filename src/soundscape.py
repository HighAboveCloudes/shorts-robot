"""Film-style sound for long videos (rules: docs/SOUND.md).
- ambience(): a never-silent bed that follows the picture (cabin hum, storm, jungle, river...), with pre-laps.
- music_envelope(): music cues per scene (stop / cut / low / on / swell / silence).
- hits(): one-shots (thunder synced to lightning, crash, plane fly-over).
Everything is synthesised with numpy (no downloads, no licences)."""
import numpy as np

SR = 44100
LOOP = 24.0          # seconds per ambience loop (tiled with crossfades)
PRELAP = 0.6         # next scene's ambience starts this early


def _rng(seed): return np.random.default_rng(seed)


def _band(x, lo=None, hi=None):
    """Soft-edged FFT band-pass (fast on long arrays)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x)).astype(np.float32)


def _noise(n, r, kind="white"):
    w = r.standard_normal(n).astype(np.float32)
    if kind == "brown":
        b = np.cumsum(w); b -= np.convolve(b, np.ones(4410) / 4410, "same"); return (b / (np.abs(b).max() + 1e-9)).astype(np.float32)
    if kind == "pink":
        return _band(w, None, 2500) * 0.7 + _band(w, 2500, None) * 0.25
    return w


def _lfo(n, hz, r, depth=0.5):
    t = np.arange(n) / SR
    return (1 - depth + depth * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t + r.uniform(0, 6.28)))).astype(np.float32)


def _norm(x, rms=0.1):
    return (x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * rms).astype(np.float32)


def _chirps(n, r, rate, f0, f1, dur, amp, sweep=True):
    out = np.zeros(n, np.float32)
    for _ in range(int(rate * n / SR)):
        s = int(r.uniform(0, n - dur * SR - 1)); L = int(dur * SR * r.uniform(0.6, 1.2)); tl = np.arange(L) / SR
        f = r.uniform(f0, f1); fe = f * (r.uniform(0.6, 1.5) if sweep else 1)
        ph = 2 * np.pi * np.cumsum(np.linspace(f, fe, L)) / SR
        env = np.sin(np.pi * np.arange(L) / L) ** 2
        out[s:s + L] += np.sin(ph) * env * amp * r.uniform(0.4, 1)
    return out


def _bed(kind, seed=0):
    """One LOOP-second ambience of the given kind, RMS-normalised to 0.1."""
    r = _rng(sum(map(ord, kind)) * 31 + seed); n = int(LOOP * SR); t = np.arange(n) / SR
    if kind == "room":
        x = _band(_noise(n, r), None, 400) * 0.6 + _band(_noise(n, r), 2000, 6000) * 0.05
    elif kind == "hall":
        murmur = _band(_noise(n, r), 250, 1400) * _lfo(n, 4.0, r, 0.7) * _lfo(n, 0.3, r, 0.5)
        x = _band(_noise(n, r), None, 400) * 0.5 + murmur * 0.8
    elif kind == "street":
        x = _band(_noise(n, r, "brown"), None, 180) * 1.2 + _chirps(n, r, 0.5, 2500, 4500, 0.15, 0.08)
        for c in r.uniform(0, LOOP - 6, 2):   # cars passing
            s, L = int(c * SR), int(5 * SR); env = np.sin(np.pi * np.arange(L) / L) ** 3
            x[s:s + L] += _band(_noise(L, r), 120, 900) * env * 0.6
    elif kind in ("airport", "cabin", "cabin_storm", "storm_air"):
        hum = sum(np.sin(2 * np.pi * f * t * (1 + 0.002 * np.sin(2 * np.pi * 0.2 * t))) * a for f, a in ((67, 0.5), (134, 0.35), (201, 0.18), (268, 0.08)))
        beat = 1 + 0.25 * np.sin(2 * np.pi * 1.3 * t)          # four propellers slightly out of sync
        x = hum * beat * 0.5 + _band(_noise(n, r, "brown"), None, 300) * 1.0 + _band(_noise(n, r), 1500, 6000) * 0.08
        if kind == "airport":
            x = _band(x, None, 700) * 0.6 + _band(_noise(n, r), 200, 2000) * 0.15 * _lfo(n, 0.1, r)
        if kind in ("cabin_storm", "storm_air"):
            x = x * _lfo(n, 0.7, r, 0.35) + _band(_noise(n, r), 800, 7000) * 0.35 * _lfo(n, 0.25, r, 0.6)   # rain on the hull
            rattle = np.zeros(n, np.float32)
            for c in r.uniform(0, LOOP, 60):
                s = int(c * SR); L = min(n - s, int(0.05 * SR)); rattle[s:s + L] += _noise(L, r) * np.exp(-np.arange(L) / (0.01 * SR))
            x = x + _band(rattle, 300, 3000) * 0.5
        if kind == "storm_air":
            x = x * 0.6 + _band(_noise(n, r), 150, 900) * _lfo(n, 0.15, r, 0.7) * 1.2   # wind
    elif kind == "fall":
        x = _band(_noise(n, r), 120, 1600) * _lfo(n, 0.4, r, 0.5) * (1 + 0.3 * np.sin(2 * np.pi * 11 * t)) + _band(_noise(n, r), None, 150) * 0.8
    elif kind == "jungle":
        cic = np.sin(2 * np.pi * 4600 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 55 * t))) * _lfo(n, 0.07, r, 0.9) * 0.12
        x = _band(_noise(n, r), None, 500) * 0.4 + cic + _chirps(n, r, 0.6, 1800, 3800, 0.25, 0.25) + _chirps(n, r, 0.25, 700, 1200, 0.4, 0.15, False)
        drips = np.zeros(n, np.float32)
        for c in r.uniform(0, LOOP, 40):
            s = int(c * SR); L = int(0.04 * SR); f = r.uniform(900, 2200)
            drips[s:s + L] += np.sin(2 * np.pi * f * np.arange(L) / SR) * np.exp(-np.arange(L) / (0.008 * SR))
        x = x + drips * 0.25
    elif kind == "jungle_night":
        pulses = (np.sin(2 * np.pi * 3.2 * t) > 0.3) * (np.sin(2 * np.pi * 30 * t) > 0)
        crick = np.sin(2 * np.pi * 4200 * t) * pulses * 0.18 + np.sin(2 * np.pi * 5100 * t) * (np.sin(2 * np.pi * 2.3 * t + 1) > 0.5) * (np.sin(2 * np.pi * 24 * t) > 0) * 0.08
        frogs = np.zeros(n, np.float32)
        for c in r.uniform(0, LOOP - 1, 18):
            s = int(c * SR); L = int(0.25 * SR); tl = np.arange(L) / SR; f = r.uniform(280, 520)
            frogs[s:s + L] += np.sin(2 * np.pi * f * tl) * (np.sin(2 * np.pi * 28 * tl) > 0) * np.sin(np.pi * tl / tl[-1])
        x = crick + frogs * 0.2 + _band(_noise(n, r), None, 300) * 0.3
    elif kind == "rain":
        x = _band(_noise(n, r), 900, 9000) * _lfo(n, 0.1, r, 0.3)
        for c in r.uniform(0, LOOP, 400):
            s = int(c * SR); L = int(0.01 * SR); x[s:s + L] += _noise(L, r) * 0.8 * np.exp(-np.arange(L) / (0.002 * SR))
    elif kind in ("river", "stream"):
        hi = 900 if kind == "river" else 2600
        x = _band(_noise(n, r, "pink"), 80, hi) * _lfo(n, 0.3, r, 0.25)
        bub = np.zeros(n, np.float32)
        for c in r.uniform(0, LOOP, 160 if kind == "stream" else 60):
            s = int(c * SR); L = int(0.03 * SR); tl = np.arange(L) / SR; f = r.uniform(400, 1400)
            bub[s:s + L] += np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 1.6, L)) / SR) * np.exp(-tl / 0.01)
        x = x + bub * (0.35 if kind == "stream" else 0.2) + (_chirps(n, r, 0.3, 1800, 3500, 0.2, 0.15) if kind == "river" else 0)
    elif kind == "polar":
        x = _band(_noise(n, r), 200, 1200) * _lfo(n, 0.12, r, 0.8) + _band(_noise(n, r), 700, 2500) * _lfo(n, 0.23, r, 0.9) * 0.5
    elif kind == "mountain":   # high wind: gusts, a hollow howl, blown snow
        gust = _lfo(n, 0.09, r, 0.85) * _lfo(n, 0.31, r, 0.4)
        howl = sum(_band(_noise(n, r), f * 0.92, f * 1.08) * _lfo(n, r.uniform(0.05, 0.2), r, 0.9) for f in (310, 470, 640)) * 1.6
        x = _band(_noise(n, r, "pink"), 120, 1800) * gust + howl * gust + _band(_noise(n, r), 3000, 9000) * gust * 0.12
    elif kind == "sea":        # open ocean: slow swells, breaking crests, water slapping wood
        sw = np.zeros(n, np.float32); c = r.uniform(0, 2)
        while c < LOOP:
            L = int(r.uniform(5, 8) * SR); s0 = int(c * SR); e0 = min(n, s0 + L); env = np.sin(np.pi * np.arange(e0 - s0) / L) ** 2
            sw[s0:e0] += env * r.uniform(0.6, 1.0); c += r.uniform(3.5, 6)
        x = _band(_noise(n, r, "pink"), 60, 1400) * (0.35 + sw) + _band(_noise(n, r), 1500, 6000) * sw ** 3 * 0.25
        for c in r.uniform(0, LOOP - 0.2, 30):
            s0 = int(c * SR); L = int(0.12 * SR); x[s0:s0 + L] += _band(_noise(L, r), 300, 1500) * np.exp(-np.arange(L) / (0.03 * SR)) * 0.5
    elif kind == "cave":       # inside ice: low rumble, slow drips, creaks
        x = _band(_noise(n, r, "brown"), None, 120) * 1.2 + _band(_noise(n, r), 200, 600) * _lfo(n, 0.05, r, 0.8) * 0.15
        for c in r.uniform(0, LOOP - 0.5, 14):
            s0 = int(c * SR); L = int(0.4 * SR); f = r.uniform(1200, 2600); tl = np.arange(L) / SR
            x[s0:s0 + L] += np.sin(2 * np.pi * f * tl * (1 - 0.3 * tl)) * np.exp(-tl / 0.05) * 0.6
        for c in r.uniform(0, LOOP - 1.5, 2):
            s0 = int(c * SR); L = int(1.2 * SR); x[s0:s0 + L] += _band(_noise(L, r), 80, 400) * np.sin(np.pi * np.arange(L) / L) * 0.7
    elif kind == "underwater":
        x = _band(_noise(n, r, "brown"), None, 260) * 1.4 * _lfo(n, 0.15, r, 0.4)
        for c in r.uniform(0, LOOP - 0.2, 50):
            s0 = int(c * SR); L = int(0.06 * SR); tl = np.arange(L) / SR; f = r.uniform(300, 900)
            x[s0:s0 + L] += np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 2.2, L)) / SR) * np.exp(-tl / 0.02) * 0.4
    else:
        x = np.zeros(n, np.float32)
    x = np.asarray(x, np.float32)
    return _norm(x) if np.any(x) else x


# relative loudness of each bed (dB vs the voice's RMS)
LEVEL = {"room": -30, "hall": -27, "street": -26, "airport": -24, "cabin": -21, "cabin_storm": -17, "storm_air": -15,
         "fall": -15, "jungle": -24, "jungle_night": -25, "rain": -25, "river": -23, "stream": -24, "polar": -22,
         "mountain": -21, "sea": -22, "cave": -25, "underwater": -22}


def auto_kind(scene):
    """Ambience kind from the script's background name, effects and figures (docs/SOUND.md)."""
    if scene.get("amb"): return scene["amb"]
    bg = (scene.get("bg") or "").lower(); fx = scene.get("fx") or []
    if "night" in fx: return "jungle_night"
    if any(f.get("pose") == "fall" for f in scene.get("figs") or []): return "fall"
    pre = [("sea_ice", "polar"), ("ship_ice", "polar"), ("ice_bear", "polar"), ("camp_winter", "polar"), ("cliffs", "polar"), ("crevasse", "cave"),
           ("underwater", "underwater"), ("sea", "sea"), ("ocean", "sea"), ("raft", "sea"), ("ship_rescue", "sea"), ("ship_sinking", "sea"), ("ship_night", "sea"),
           ("galley", "cabin"), ("ship_deck", "sea"), ("harbor", "street"), ("village", "street"), ("beach", "sea"), ("basecamp", "mountain"), ("camp_night", "mountain"),
           ("glacier", "mountain"), ("moraine", "mountain"), ("ridge", "mountain"), ("summit", "mountain"), ("slope", "mountain"), ("cliff", "mountain"),
           ("peaks", "mountain"), ("west_face", "mountain"), ("ice_wall", "mountain"), ("lakes", "mountain"), ("mountains", "mountain"), ("sky_void", "mountain"),
           ("shore", "polar"), ("camp", "polar"), ("tundra", "polar"), ("blizzard", "polar"), ("polar", "polar"), ("lookout", "polar"), ("spring", "polar"),
           ("tent", "room"), ("newsroom", "room"), ("desk", "room"), ("nome", "street"), ("seattle", "street"), ("london", "street"), ("ny_", "street"),
           ("uk_", "street"), ("alaska", "street")]
    for key, kind in pre:
        if key in bg: return kind
    rules = [("cabin", "cabin_storm" if "storm" in bg or "storm" in fx else "cabin"), ("sky_storm", "storm_air"), ("sky_break", "storm_air"),
             ("sky", "fall"), ("airport", "airport"), ("creek", "stream"), ("stream", "stream"), ("river", "river"), ("caiman", "river"),
             ("canoe", "river"), ("hut_inside", "jungle"), ("hut", "river"), ("jungle", "jungle"), ("wreck", "jungle"), ("canopy", "jungle"),
             ("station", "jungle"), ("bats", "jungle_night"), ("hospital", "room"), ("lab", "room"), ("home", "room"), ("room", "room"),
             ("hall", "hall"), ("school", "hall"), ("street", "street"), ("city", "street"), ("antarctic", "polar"), ("ice", "polar"), ("snow", "polar")]
    for key, kind in rules:
        if key in bg: return kind
    return "room"


def _pk(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def _place(out, clip, at, gain=1.0):
    s = int(at * SR)
    if s >= len(out) or s + len(clip) <= 0: return
    a = max(0, -s); s = max(0, s); e = min(len(out), s + len(clip) - a)
    out[s:e] += clip[a:a + e - s] * gain


def ambience(scenes, times, duration, voice_rms, music_gain):
    """scenes: script scenes; times: [(start, end)] per scene; music_gain: per-sample music envelope (for fill-in)."""
    n = int(duration * SR); out = np.zeros(n, np.float32); cache = {}
    for i, sc in enumerate(scenes):
        s, e = times[i]
        if sc.get("silence") or sc.get("map") or (sc.get("visual") and not sc.get("bg")):
            kinds = ["room"] if not sc.get("silence") else []
        else:
            kinds = [auto_kind(sc)]
            if set(sc.get("fx") or []) & {"rain", "storm"} and kinds[0] not in ("cabin_storm", "storm_air", "rain"): kinds.append("rain")
        a, b = max(0.0, s - PRELAP), min(duration, e + 0.25)
        L = int((b - a) * SR)
        if L <= 0: continue
        fade_in = int(min(PRELAP + 0.2, (b - a) / 2) * SR); fade_out = int(min(0.6, (b - a) / 2) * SR)
        win = np.ones(L, np.float32); win[:fade_in] = np.linspace(0, 1, fade_in) ** 0.7; win[L - fade_out:] = np.linspace(1, 0, fade_out) ** 0.7
        for k in kinds:
            if k == "none": continue
            if k not in cache: cache[k] = _bed(k)
            loop = cache[k]; start = int(a * SR) % len(loop)
            seg = np.resize(np.roll(loop, -start), L)
            out[int(a * SR):int(a * SR) + L] += seg * win * (voice_rms * 10 ** (LEVEL.get(k, -26) / 20) / 0.1)
    # when the music is stopped, let the world breathe a little louder (+3 dB)
    fill = 1 + 0.41 * (1 - np.clip(music_gain[:n], 0, 1))
    return out * fill


def music_envelope(scenes, times, duration):
    """Per-sample music gain from scene cues: stop / cut / low / on / swell / silence."""
    n = int(duration * SR); g = np.ones(n, np.float32); level = 1.0; pts = [(0.0, 1.0)]
    for i, sc in enumerate(scenes):
        s, e = times[i]; cue = sc.get("music")
        if sc.get("silence"): pts += [(s, pts[-1][1]), (s + 0.05, 0.0), (e, 0.0)]; continue
        if cue in ("stop", "cut"): level = 0.0; pts += [(s, pts[-1][1]), (s + (0.05 if cue == "cut" else 0.4), 0.0)]
        elif cue == "low": level = 0.45; pts += [(s, pts[-1][1]), (s + 1.0, 0.45)]
        elif cue == "on": level = 1.0; pts += [(s, pts[-1][1]), (s + 2.0, 1.0)]
        elif cue == "swell": pts += [(s, pts[-1][1]), (s + 1.5, 1.45), (max(s + 1.6, e - 1.0), 1.45), (e + 1.0, level)]
        else: pts += [(e, level)]
    pts.append((duration, pts[-1][1]))
    ts = np.array([p[0] for p in pts]); vs = np.array([p[1] for p in pts])
    order = np.argsort(ts, kind="stable")
    return np.interp(np.arange(n) / SR, ts[order], vs[order]).astype(np.float32)


def thunder(r, length=3.5):
    n = int(length * SR); t = np.arange(n) / SR
    crack = _band(_noise(n, r), 1500, None) * np.exp(-t / 0.08) * 0.6
    rumble = _band(_noise(n, r, "brown"), None, 220) * np.exp(-t / 1.2) * (1 + 0.5 * np.sin(2 * np.pi * 3 * t)) * 2.0
    return (crack + rumble).astype(np.float32)


def crash(r, length=2.5):
    n = int(length * SR); t = np.arange(n) / SR
    metal = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((780, 0.5), (1270, 0.35), (1930, 0.25), (2650, 0.2))) * 0.3
    burst = _band(_noise(n, r), 300, 5000) * np.exp(-t / 0.25)
    low = np.sin(2 * np.pi * np.cumsum(60 * np.exp(-t * 2) + 35) / SR) * np.exp(-t / 0.7)
    return (metal + burst + low).astype(np.float32)


def boom(r, length=2.0):
    n = int(length * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 3) + 32) / SR) * np.exp(-t / 0.6) + _band(_noise(n, r), None, 200) * np.exp(-t / 0.3) * 0.5).astype(np.float32)


def crack(r, length=1.6):
    """Ice or snow giving way: a sharp snap, a splintering tail, a low thud."""
    n = int(length * SR); t = np.arange(n) / SR
    snap = _band(_noise(n, r), 1200, None) * np.exp(-t / 0.02)
    tail = np.zeros(n, np.float32)
    for c in np.sort(r.uniform(0, 0.5, 14)):
        s0 = int(c * SR); L = min(n - s0, int(0.03 * SR)); tail[s0:s0 + L] += _noise(L, r) * np.exp(-np.arange(L) / (0.006 * SR)) * r.uniform(0.2, 0.7)
    thud = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 6) + 40) / SR) * np.exp(-t / 0.25)
    return (snap + _band(tail, 600, 6000) * 0.8 + thud * 0.7).astype(np.float32)


def flyover(r, length):
    """A distant propeller plane passing over: matches LongToon's searchplane (crosses every ~9.6 s, nearest at ~4.8 s)."""
    n = int(length * SR); t = np.arange(n) / SR
    period = 2600 / 9 / 30; ph = (t % period) / period; near = np.exp(-((ph - 1300 / 2600) / 0.18) ** 2)
    pitch = 1 + 0.04 * np.tanh((1300 / 2600 - ph) * 8)                       # doppler: higher coming in, lower going away
    f = 92 * pitch; buzz = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 2, 3, 4))
    return (_band(buzz.astype(np.float32), None, 1200) * (0.15 + near) + _band(_noise(n, r), 300, 2000) * near * 0.3).astype(np.float32)


def hits(scenes, times, duration, voice_rms):
    """One-shots: script "hit", thunder on lightning flashes (LongToon flashes at frame 0 and every 70 frames), debris crash, fly-overs."""
    r = _rng(7); n = int(duration * SR); out = np.zeros(n, np.float32); ref = voice_rms * 3.0
    for i, sc in enumerate(scenes):
        s, e = times[i]; fx = sc.get("fx") or []
        h = sc.get("hit") or ("crash" if "debris" in fx else None)
        if h: _place(out, _pk({"thunder": thunder, "crash": crash, "boom": boom, "crack": crack}[h](r)) * ref, s)
        if "storm" in fx:
            k = 0
            while s + k * 70 / 30 < e:
                _place(out, _pk(thunder(r)) * ref * r.uniform(0.3, 0.55), s + k * 70 / 30 + r.uniform(0.1, 0.6)); k += 1
        if "searchplane" in fx:
            _place(out, _norm(flyover(r, e - s + 0.5), 1) * voice_rms * 10 ** (-17 / 20), s)
    return out
