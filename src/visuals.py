"""Visuals step: fetch a free vertical stock clip (Pexels, then Pixabay) or make a free AI image
(Cloudflare Workers AI, FLUX schnell) for each scene. Keys come from environment variables:
PEXELS_API_KEY, PIXABAY_API_KEY, CF_ACCOUNT_ID, CF_API_TOKEN. Stock clips must pass a tag check; otherwise the scene gets an AI image."""
import base64, json, os, urllib.parse, urllib.request
from pathlib import Path

STYLE = "cinematic, moody dark lighting, warm golden rim light, film grain, shallow depth of field, no text, no faces in close-up"

def _get(url, headers=None):
    req = urllib.request.Request(url, headers={"User-Agent": "shorts-bot/0.1", **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

def _download(url, dest):
    Path(dest).write_bytes(_get(url))
    return dest

def pexels_video(query, dest, used=(), wide=False):
    key = os.environ.get("PEXELS_API_KEY")
    if not key: return None
    q = urllib.parse.urlencode({"query": query, "orientation": "landscape" if wide else "portrait", "size": "medium", "per_page": 15})
    data = json.loads(_get(f"https://api.pexels.com/videos/search?{q}", {"Authorization": key}))
    for v in data.get("videos", []):
        if str(v["id"]) in used or v.get("duration", 0) < 4: continue
        files = [f for f in v["video_files"] if f.get("height") and (f["width"] >= 1280 and f["width"] > f["height"] if wide else f["height"] >= 1280 and f["height"] > f["width"])]
        if files:
            best = min(files, key=lambda f: abs(max(f["height"], f["width"]) - 1920))
            return {"src": _download(best["link"], dest), "id": str(v["id"]), "credit": v["user"]["name"]}
    return None

STOP = {"a", "an", "the", "and", "or", "of", "in", "on", "at", "to", "with", "dark", "night", "close", "up", "time", "lapse",
        "slow", "motion", "morning", "alone", "early", "light", "city"}

def _stem(w):
    w = w.lower().strip()
    return w[:-1] if len(w) > 3 and w.endswith("s") else w

def relevant(query, tags):
    """Stock search engines return loosely related clips (we once got a dog for 'man lying on couch').
    Keep a clip only if its tags contain the query's subject (first meaningful word) or two of its words."""
    words = [_stem(w) for w in query.split() if w.lower() not in STOP]
    tagset = {_stem(x) for t in tags for x in t.replace(",", " ").split()}
    if not words:
        return True
    hits = sum(1 for w in words if w in tagset)
    return words[0] in tagset or hits >= 2

def pixabay_video(query, dest, used=(), wide=False):
    key = os.environ.get("PIXABAY_API_KEY")
    if not key: return None
    q = urllib.parse.urlencode({"key": key, "q": query, "per_page": 20, "safesearch": "true"})
    data = json.loads(_get(f"https://pixabay.com/api/videos/?{q}"))
    for h in data.get("hits", []):
        if str(h["id"]) in used: continue
        if not relevant(query, [h.get("tags", "")]):
            print(f"  skip off-topic clip for '{query}': {h.get('tags', '')}"); continue
        v = h["videos"].get("large") or h["videos"].get("medium")
        if v and v.get("url"):
            return {"src": _download(v["url"], dest), "id": str(h["id"]), "credit": h.get("user", "")}
    return None

def flux_image(prompt, dest, wide=False):
    acc, tok = os.environ.get("CF_ACCOUNT_ID"), os.environ.get("CF_API_TOKEN")
    if not (acc and tok): return None
    body = json.dumps({"prompt": f"{prompt}, {STYLE}, " + ("wide 16:9 cinematic frame" if wide else "vertical 9:16"), "steps": 4}).encode()
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/black-forest-labs/flux-1-schnell",
                                 data=body, headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        img = json.loads(r.read())["result"]["image"]
    Path(dest).write_bytes(base64.b64decode(img))
    return {"src": dest, "id": "ai", "credit": "AI image"}

def scene_background(scene, idx, folder, used, wide=False):
    """footage query first; AI image if the scene asks for one or no clip is found; else procedural."""
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    if scene.get("image_prompt"):
        try:
            r = flux_image(scene["image_prompt"], str(folder / f"s{idx}.jpg"), wide)
            if r: return {"kind": "image", "src": r["src"]}, r
        except Exception as e:
            print("AI image error:", e)
    if scene.get("footage"):
        for fn in (pexels_video, pixabay_video):
            try:
                r = fn(scene["footage"], str(folder / f"s{idx}.mp4"), used, wide)
            except Exception as e:
                print("footage error:", fn.__name__, e); r = None
            if r:
                used.add(r["id"]); return {"kind": "video", "src": r["src"]}, r
        # no fitting clip: paint the scene instead, in the channel's look
        try:
            r = flux_image(f"cinematic photo of {scene['footage']}", str(folder / f"s{idx}.jpg"), wide)
            if r: return {"kind": "image", "src": r["src"]}, r
        except Exception as e:
            print("AI image error:", e)
    return None, None
