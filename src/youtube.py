"""YouTube: one-time sign-in, upload a Short, list and manage the channel's videos.
Secrets (env): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN."""
import os, sys, time, urllib.parse
from pathlib import Path
from net import request, form

SCOPES = "https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly"  # force-ssl: captions + comments
REDIRECT = "http://localhost"

def consent_url(client_id):
    q = {"client_id": client_id, "redirect_uri": REDIRECT, "response_type": "code", "scope": SCOPES,
         "access_type": "offline", "prompt": "consent"}
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(q)

def exchange_code(client_id, client_secret, code):
    r = form("https://oauth2.googleapis.com/token", {"code": code, "client_id": client_id, "client_secret": client_secret,
                                                      "redirect_uri": REDIRECT, "grant_type": "authorization_code"})
    return r["refresh_token"]

_tok = {}
def access_token():
    if _tok.get("v") and _tok["exp"] > time.time():
        return _tok["v"]
    r = form("https://oauth2.googleapis.com/token", {"client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
                                                      "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"})
    _tok.update(v=r["access_token"], exp=time.time() + r.get("expires_in", 3600) - 120)
    return r["access_token"]

def _auth():
    return {"Authorization": f"Bearer {access_token()}"}

def upload(video_path, title, description, tags, ai_realistic=False, privacy="public", category="22", publish_at=None):
    """publish_at (ISO UTC): upload private and let YouTube publish it later, after HD processing and checks (docs/YOUTUBE.md)."""
    tags, total = [t for t in tags if t], 0
    keep = []
    for t in tags:                       # YouTube rejects more than ~500 characters of tags
        total += len(t) + 3
        if total > 450: break
        keep.append(t)
    status = {"privacyStatus": "private" if publish_at else privacy, "selfDeclaredMadeForKids": False,
              "containsSyntheticMedia": bool(ai_realistic), "embeddable": True, "publicStatsViewable": True, "license": "youtube"}
    if publish_at: status["publishAt"] = publish_at
    meta = {"snippet": {"title": title[:100], "description": description[:4900], "tags": keep, "categoryId": str(category),
                        "defaultLanguage": "en", "defaultAudioLanguage": "en"}, "status": status}
    size = Path(video_path).stat().st_size
    h = {**_auth(), "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}
    resp, _ = request("POST", "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                      data=meta, headers=h, raw=True)
    loc = resp.headers["Location"]
    r = request("PUT", loc, data=Path(video_path).read_bytes(), headers={"Content-Type": "video/mp4"}, timeout=1800)
    return r["id"]

def add_captions(video_id, srt_path, lang="en", name="English"):
    """Exact subtitles from our own script (better than auto-captions; searchable text). 400 quota units."""
    meta = {"snippet": {"videoId": video_id, "language": lang, "name": name, "isDraft": False}}
    b = "----robotcaptions"
    body = (f"--{b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode() + __import__("json").dumps(meta).encode()
            + f"\r\n--{b}\r\nContent-Type: application/octet-stream\r\n\r\n".encode() + Path(srt_path).read_bytes() + f"\r\n--{b}--\r\n".encode())
    return request("POST", "https://www.googleapis.com/upload/youtube/v3/captions",
                   params={"part": "snippet", "uploadType": "multipart"}, data=body,
                   headers={**_auth(), "Content-Type": f"multipart/related; boundary={b}"})

def playlist(title, description):
    """Id of the channel playlist with this title, created (public) if missing."""
    r = request("GET", "https://www.googleapis.com/youtube/v3/playlists", headers=_auth(), params={"part": "snippet", "mine": "true", "maxResults": 50})
    for it in r.get("items", []):
        if it["snippet"]["title"] == title: return it["id"]
    r = request("POST", "https://www.googleapis.com/youtube/v3/playlists", headers=_auth(), params={"part": "snippet,status"},
                data={"snippet": {"title": title, "description": description, "defaultLanguage": "en"}, "status": {"privacyStatus": "public"}})
    return r["id"]

def add_to_playlist(playlist_id, video_id):
    return request("POST", "https://www.googleapis.com/youtube/v3/playlistItems", headers=_auth(), params={"part": "snippet"},
                   data={"snippet": {"playlistId": playlist_id, "resourceId": {"kind": "youtube#video", "videoId": video_id}}})

def comment(video_id, text):
    """Top comment from the channel (a question to start the conversation). The API can't pin; pin it in the Studio app."""
    return request("POST", "https://www.googleapis.com/youtube/v3/commentThreads", headers=_auth(), params={"part": "snippet"},
                   data={"snippet": {"videoId": video_id, "topLevelComment": {"snippet": {"textOriginal": text}}}})

def channel_handle():
    r = request("GET", "https://www.googleapis.com/youtube/v3/channels", headers=_auth(), params={"part": "snippet", "mine": "true"})
    return r["items"][0]["snippet"].get("customUrl", "")

def wait_processed(video_id, timeout=480, every=20):
    """Wait until YouTube has processed an upload (up to 8 min). Returns the processing status."""
    t0, st = time.time(), None
    while time.time() - t0 < timeout:
        try:
            items = request("GET", "https://www.googleapis.com/youtube/v3/videos", headers=_auth(),
                            params={"part": "processingDetails", "id": video_id}).get("items") or []
            st = items[0].get("processingDetails", {}).get("processingStatus") if items else None
        except Exception as e:
            print("processing check failed:", str(e)[:200])
        if st in ("succeeded", "failed", "terminated"):
            return st
        time.sleep(every)
    return st or "timeout"


def set_thumbnail(video_id, image_path):
    """Custom thumbnails need a phone-verified channel (youtube.com/verify); fails with 403 otherwise."""
    return request("POST", "https://www.googleapis.com/upload/youtube/v3/thumbnails/set",
                   params={"videoId": video_id}, data=Path(image_path).read_bytes(),
                   headers={**_auth(), "Content-Type": "image/jpeg"})

def my_channel():
    r = request("GET", "https://www.googleapis.com/youtube/v3/channels", headers=_auth(),
                params={"part": "snippet,statistics,contentDetails", "mine": "true"})
    return r["items"][0] if r.get("items") else None

def my_videos():
    ch = my_channel()
    if not ch: return []
    uploads = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    r = request("GET", "https://www.googleapis.com/youtube/v3/playlistItems", headers=_auth(),
                params={"part": "snippet", "playlistId": uploads, "maxResults": 50})
    return [{"id": i["snippet"]["resourceId"]["videoId"], "title": i["snippet"]["title"], "date": i["snippet"]["publishedAt"]} for i in r.get("items", [])]

def set_private(video_id):
    """Hide an old video (can be undone in YouTube Studio), safer than deleting."""
    request("PUT", "https://www.googleapis.com/youtube/v3/videos?part=status", headers=_auth(),
            data={"id": video_id, "status": {"privacyStatus": "private"}})

def stats(video_ids):
    r = request("GET", "https://www.googleapis.com/youtube/v3/videos", headers=_auth(),
                params={"part": "statistics", "id": ",".join(video_ids)})
    return {i["id"]: i["statistics"] for i in r.get("items", [])}

def analytics(start, end, metrics="views,engagedViews,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained"):
    """Per-video report from YouTube Analytics (data lags 1-2 days)."""
    params = {"ids": "channel==MINE", "startDate": start, "endDate": end, "metrics": metrics,
              "dimensions": "video", "sort": "-views", "maxResults": "50"}
    try:
        return request("GET", "https://youtubeanalytics.googleapis.com/v2/reports", headers=_auth(), params=params)
    except RuntimeError as e:
        if "engagedViews" in metrics:
            print("analytics without engagedViews:", str(e)[:200])
            return analytics(start, end, metrics.replace("engagedViews,", ""))
        raise

def channel_full():
    r = request("GET", "https://www.googleapis.com/youtube/v3/channels", headers=_auth(),
                params={"part": "snippet,brandingSettings,statistics,contentDetails", "mine": "true"})
    return r["items"][0]

CHANNEL_DESCRIPTION = """One push a day to become unstoppable.

Short, hard-hitting motivation on discipline, mindset and self-improvement. No fluff, just the reminder you need to get up and do the thing.

New Shorts every day.
Instagram: @unstoppable.dayone"""
CHANNEL_KEYWORDS = 'motivation discipline mindset "self improvement" "daily motivation" "motivational speech" habits success "no excuses" shorts'

def set_branding(banner_path=None):
    """Channel description, keywords, language and banner. The profile picture and handle can't be set through the API."""
    ch = request("GET", "https://www.googleapis.com/youtube/v3/channels", headers=_auth(),
                 params={"part": "brandingSettings", "mine": "true"})["items"][0]
    bs = ch.get("brandingSettings", {})
    c = bs.setdefault("channel", {})
    c.update(description=CHANNEL_DESCRIPTION, keywords=CHANNEL_KEYWORDS, defaultLanguage="en")
    if banner_path:
        r = request("POST", "https://www.googleapis.com/upload/youtube/v3/channelBanners/insert?uploadType=media",
                    data=Path(banner_path).read_bytes(), headers={**_auth(), "Content-Type": "image/png"}, timeout=300)
        bs.setdefault("image", {})["bannerExternalUrl"] = r["url"]
        print("banner uploaded")
    request("PUT", "https://www.googleapis.com/youtube/v3/channels?part=brandingSettings", headers=_auth(),
            data={"id": ch["id"], "brandingSettings": bs})
    print("channel branding updated")

def set_language_all(lang="en"):
    """Tell YouTube our public videos are in English, so it tests them on English-speaking viewers."""
    for v in my_videos():
        r = request("GET", "https://www.googleapis.com/youtube/v3/videos", headers=_auth(), params={"part": "snippet,status", "id": v["id"]})
        if not r.get("items"): continue
        it = r["items"][0]
        if it["status"]["privacyStatus"] != "public": continue
        sn = it["snippet"]
        if sn.get("defaultAudioLanguage", "").startswith(lang) and sn.get("defaultLanguage", "").startswith(lang): continue
        body = {"id": v["id"], "snippet": {"title": sn["title"], "description": sn.get("description", ""), "tags": sn.get("tags", []),
                                           "categoryId": sn["categoryId"], "defaultLanguage": lang, "defaultAudioLanguage": lang}}
        request("PUT", "https://www.googleapis.com/youtube/v3/videos?part=snippet", headers=_auth(), data=body)
        print("language set:", v["title"])

def report():
    """Print everything Claude needs to judge how the channel is doing."""
    import json
    from datetime import date, timedelta
    ch = channel_full()
    print("CHANNEL", json.dumps({"id": ch["id"], "title": ch["snippet"]["title"], "customUrl": ch["snippet"].get("customUrl"),
                                 "country": ch["snippet"].get("country"), "stats": ch["statistics"],
                                 "branding": ch.get("brandingSettings", {})}, ensure_ascii=False))
    vids = my_videos()
    st = stats([v["id"] for v in vids]) if vids else {}
    for v in vids:
        print("VIDEO", json.dumps({**v, **st.get(v["id"], {})}, ensure_ascii=False))
    end = date.today(); start = end - timedelta(days=10)
    print("ANALYTICS", json.dumps(analytics(start.isoformat(), end.isoformat())))

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "url":
        print(consent_url(os.environ["YT_CLIENT_ID"]))
    elif cmd == "code":  # python youtube.py code "<the whole localhost URL or just the code>"
        raw = sys.argv[2]
        code = urllib.parse.parse_qs(urllib.parse.urlparse(raw).query).get("code", [raw])[0]
        print(exchange_code(os.environ["YT_CLIENT_ID"], os.environ["YT_CLIENT_SECRET"], code))
    elif cmd == "report":
        report()
    elif cmd == "branding":
        set_branding(sys.argv[2] if len(sys.argv) > 2 else None)
        set_language_all()
    elif cmd == "channel":
        ch = my_channel(); print(ch["snippet"]["title"], ch["statistics"])
        for v in my_videos(): print(v)
