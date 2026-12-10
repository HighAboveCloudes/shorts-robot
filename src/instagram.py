"""Instagram Reels through the official API.
Two ways to sign in (the robot uses whichever secret is present):
  A) Instagram Login (simplest): secret IG_TOKEN, the token from the app dashboard's "Generate token".
     It lasts about 60 days; the robot asks Instagram to extend it once a week.
  B) Facebook Login: secrets IG_USER_ID + IG_PAGE_TOKEN."""
import os, re, subprocess, sys, time
from datetime import datetime, timezone
from pathlib import Path
from net import request

V = os.environ.get("GRAPH_VERSION", "v24.0")
IG_ACCOUNT_ID = "17841444689617793"  # unstoppable.dayone (shown in the Meta app dashboard)


def _extend(tok):
    """Ask Instagram to extend the token's life. Only on Mondays, so it runs about weekly."""
    if datetime.now(timezone.utc).weekday() != 0:
        return tok
    try:
        r = request("GET", "https://graph.instagram.com/refresh_access_token",
                    params={"grant_type": "ig_refresh_token", "access_token": tok})
        days = int(r.get("expires_in", 0)) // 86400
        print(f"Instagram sign-in extended, valid for about {days} more days")
        return r.get("access_token", tok)
    except Exception as e:
        print("Instagram sign-in extension skipped:", e)
        return tok


def _ctx():
    tok = os.environ.get("IG_TOKEN")
    if tok:
        # Instagram-login tokens work on graph.instagram.com; system-user tokens (Unified login) on graph.facebook.com
        try:
            g = f"https://graph.instagram.com/{V}"
            me = request("GET", f"{g}/me", params={"fields": "user_id,username", "access_token": tok}, tries=1)
            return g, _extend(tok), me.get("user_id") or me["id"]
        except RuntimeError:
            ig = os.environ.get("IG_USER_ID") or IG_ACCOUNT_ID
            return f"https://graph.facebook.com/{V}", tok, ig
    return f"https://graph.facebook.com/{V}", os.environ["IG_PAGE_TOKEN"], os.environ["IG_USER_ID"]


def ig_encode(src):
    """Re-encode to the plain format Instagram's upload server accepts: limited-range yuv420p H.264, <= 8 Mbps, AAC 48 kHz."""
    out = str(Path(src).with_suffix(".ig.mp4"))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src,
                    "-vf", "scale=1080:1920:out_range=tv,format=yuv420p", "-color_range", "tv",
                    "-c:v", "libx264", "-profile:v", "high", "-level", "4.1", "-preset", "medium", "-crf", "21",
                    "-maxrate", "8M", "-bufsize", "16M", "-r", "30", "-g", "60",
                    "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", out], check=True)
    return out


def _public_copy(video_path):
    """Put the video on a public link (a GitHub release on this repo) so Instagram can fetch it itself.
    Only works when the repo is public. Returns (url, cleanup)."""
    repo, gt = os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_TOKEN"]
    h = {"Authorization": f"Bearer {gt}", "Accept": "application/vnd.github+json"}
    tag = f"media-{int(time.time())}"
    rel = request("POST", f"https://api.github.com/repos/{repo}/releases", data={"tag_name": tag, "name": tag, "prerelease": True}, headers=h)
    data = Path(video_path).read_bytes()
    a = request("POST", f"https://uploads.github.com/repos/{repo}/releases/{rel['id']}/assets", params={"name": "reel.mp4"},
                data=data, headers={**h, "Content-Type": "video/mp4"}, timeout=600)
    def cleanup():
        try:
            request("DELETE", f"https://api.github.com/repos/{repo}/releases/{rel['id']}", headers=h)
            request("DELETE", f"https://api.github.com/repos/{repo}/git/refs/tags/{tag}", headers=h)
        except Exception as e:
            print("cleanup skipped:", e)
    return a["browser_download_url"], cleanup


def _wait_and_publish(G, ig, tok, cid):
    for _ in range(40):  # wait up to ~10 minutes for Instagram to process the video
        st = request("GET", f"{G}/{cid}", params={"fields": "status_code,status", "access_token": tok})
        if st.get("status_code") == "FINISHED":
            break
        if st.get("status_code") == "ERROR":
            raise RuntimeError(f"Instagram processing failed: {st}")
        time.sleep(15)
    else:
        raise RuntimeError("Instagram processing timed out")
    return request("POST", f"{G}/{ig}/media_publish", params={"creation_id": cid, "access_token": tok})["id"]


def tidy_caption(caption, max_tags=5):
    """Instagram allows at most 5 hashtags per post (since Dec 2025); keep the first ones."""
    tags = re.findall(r"#\w+", caption)
    for t in tags[max_tags:]:
        caption = caption.replace(" " + t, "").replace(t, "")
    return caption.strip()


def publish_reel(video_path, caption, share_to_feed=True):
    caption = tidy_caption(caption)
    video_path = ig_encode(video_path)
    G, tok, ig = _ctx()
    try:
        return _publish_resumable(G, tok, ig, video_path, caption, share_to_feed)
    except RuntimeError as e:
        if not os.environ.get("GITHUB_TOKEN"):
            raise
        print("Direct upload refused, letting Instagram fetch a public copy instead:", str(e)[:200])
    url, cleanup = _public_copy(video_path)
    try:
        c = request("POST", f"{G}/{ig}/media", params={"media_type": "REELS", "video_url": url, "caption": caption,
                                                       "share_to_feed": str(share_to_feed).lower(),
                                                       "thumb_offset": "1200", "access_token": tok})
        return _wait_and_publish(G, ig, tok, c["id"])
    finally:
        cleanup()


def _publish_resumable(G, tok, ig, video_path, caption, share_to_feed):
    c = request("POST", f"{G}/{ig}/media", params={"media_type": "REELS", "upload_type": "resumable", "caption": caption,
                                                   "share_to_feed": str(share_to_feed).lower(),
                                                       "thumb_offset": "1200", "access_token": tok})
    cid, uri = c["id"], c.get("uri") or f"https://rupload.facebook.com/ig-api-upload/{V}/{c['id']}"
    data = Path(video_path).read_bytes()
    request("POST", uri, data=data, headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(len(data)),
                                                "Content-Type": "application/octet-stream"}, timeout=1800)
    return _wait_and_publish(G, ig, tok, cid)


def insights(media_id):
    G, tok, _ = _ctx()
    return request("GET", f"{G}/{media_id}/insights", params={"metric": "views,reach,likes,comments,shares,saved", "access_token": tok})


def me():
    G, tok, ig = _ctx()
    return request("GET", f"{G}/{ig}", params={"fields": "username,followers_count,media_count", "access_token": tok})


if __name__ == "__main__":
    if sys.argv[1:2] == ["me"]:
        print(me())
