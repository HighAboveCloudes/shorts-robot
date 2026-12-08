"""Instagram Reels through the official Graph API (Facebook Login path, Page token).
Secrets (env): IG_USER_ID, IG_PAGE_TOKEN. Optional: GRAPH_VERSION.
One-time setup: python instagram.py setup <APP_ID> <APP_SECRET> <SHORT_USER_TOKEN>
prints a Page token that does not expire, plus the Instagram account id."""
import os, sys, time
from pathlib import Path
from net import request

V = os.environ.get("GRAPH_VERSION", "v24.0")
G = f"https://graph.facebook.com/{V}"

def setup(app_id, app_secret, short_token):
    long = request("GET", f"{G}/oauth/access_token", params={"grant_type": "fb_exchange_token", "client_id": app_id,
                                                             "client_secret": app_secret, "fb_exchange_token": short_token})["access_token"]
    pages = request("GET", f"{G}/me/accounts", params={"access_token": long, "fields": "id,name,access_token,instagram_business_account"})
    for p in pages.get("data", []):
        ig = p.get("instagram_business_account")
        print(f"Page: {p['name']}  IG_USER_ID={ig['id'] if ig else 'NOT LINKED'}")
        print(f"IG_PAGE_TOKEN={p['access_token']}")

def publish_reel(video_path, caption, share_to_feed=True):
    tok, ig = os.environ["IG_PAGE_TOKEN"], os.environ["IG_USER_ID"]
    c = request("POST", f"{G}/{ig}/media", params={"media_type": "REELS", "upload_type": "resumable", "caption": caption,
                                                   "share_to_feed": str(share_to_feed).lower(), "access_token": tok})
    cid, uri = c["id"], c.get("uri") or f"https://rupload.facebook.com/ig-api-upload/{V}/{c['id']}"
    data = Path(video_path).read_bytes()
    request("POST", uri, data=data, headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(len(data))}, timeout=1800)
    for _ in range(40):  # wait up to ~10 minutes for Instagram to process the video
        st = request("GET", f"{G}/{cid}", params={"fields": "status_code,status", "access_token": tok})
        if st.get("status_code") == "FINISHED": break
        if st.get("status_code") == "ERROR": raise RuntimeError(f"Instagram processing failed: {st}")
        time.sleep(15)
    else:
        raise RuntimeError("Instagram processing timed out")
    return request("POST", f"{G}/{ig}/media_publish", params={"creation_id": cid, "access_token": tok})["id"]

def insights(media_id):
    tok = os.environ["IG_PAGE_TOKEN"]
    return request("GET", f"{G}/{media_id}/insights", params={"metric": "views,reach,likes,comments,shares,saved", "access_token": tok})

if __name__ == "__main__":
    if sys.argv[1:2] == ["setup"]:
        setup(*sys.argv[2:5])
    elif sys.argv[1:2] == ["me"]:
        print(request("GET", f"{G}/{os.environ['IG_USER_ID']}", params={"fields": "username,followers_count,media_count", "access_token": os.environ["IG_PAGE_TOKEN"]}))
