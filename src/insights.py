"""Channel insights for Claude's reviews -> data/analytics.json.
YouTube Analytics API (per-video metrics, traffic sources, retention, audience) plus the
Reporting API's reach report (thumbnail impressions + CTR, which the Analytics API lacks).
Runs inside the daily robot (once a day) or by hand: python src/insights.py"""
import csv, io, json, sys, traceback
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
import youtube
from net import request

A = "https://youtubeanalytics.googleapis.com/v2/reports"
R = "https://youtubereporting.googleapis.com/v1"
START = "2026-12-01"

def q(metrics, dims=None, filters=None, sort=None, start=START, maxr=200):
    p = {"ids": "channel==MINE", "startDate": start, "endDate": date.today().isoformat(), "metrics": metrics}
    if dims: p["dimensions"] = dims
    if filters: p["filters"] = filters
    if sort: p["sort"] = sort
    if dims and dims != "day": p["maxResults"] = str(maxr)
    r = request("GET", A, headers=youtube._auth(), params=p)
    cols = [h["name"] for h in r.get("columnHeaders", [])]
    return [dict(zip(cols, row)) for row in r.get("rows", [])]

def safe(name, fn, out):
    try:
        out[name] = fn()
    except Exception as e:
        out[name] = {"error": str(e)[:300]}
        traceback.print_exc()

def reach(out):
    """Reporting API: make sure a reach job exists, then sum impressions/CTR per video from all reports so far."""
    types = [t["id"] for t in request("GET", f"{R}/reportTypes", headers=youtube._auth()).get("reportTypes", [])]
    out["report_types"] = [t for t in types if "reach" in t or "basic" in t][:20]
    want = [t for t in types if "reach" in t and t.startswith("channel_")][:1]
    if not want:
        return {"note": "no reach report type offered", "types": types[:40]}
    jobs = request("GET", f"{R}/jobs", headers=youtube._auth()).get("jobs", [])
    job = next((j for j in jobs if j["reportTypeId"] == want[0]), None)
    if not job:
        job = request("POST", f"{R}/jobs", headers=youtube._auth(), data={"reportTypeId": want[0], "name": "robot-reach"})
        return {"job": job.get("id"), "note": "job created; first reports arrive in about 1-2 days"}
    reps = request("GET", f"{R}/jobs/{job['id']}/reports", headers=youtube._auth()).get("reports", [])
    per = {}
    for rep in reps[:60]:
        _, raw = request("GET", rep["downloadUrl"], headers=youtube._auth(), raw=True)
        for row in csv.DictReader(io.StringIO(raw.decode())):
            v = per.setdefault(row.get("video_id", "?"), {"impressions": 0.0, "clicks": 0.0})
            imp = float(row.get("video_thumbnail_impressions") or 0)
            v["impressions"] += imp
            v["clicks"] += imp * float(row.get("video_thumbnail_impressions_ctr") or 0)
    for v in per.values():
        v["ctr_pct"] = round(100 * v["clicks"] / v["impressions"], 2) if v["impressions"] else None
        v["impressions"] = int(v["impressions"]); v.pop("clicks")
    return {"job": job["id"], "reports": len(reps), "per_video": per}

def main():
    posted = json.loads((ROOT / "data/posted.json").read_text())
    ids = {}
    for k, v in posted.items():
        for f in ("youtube", "youtube_long"):
            if v.get(f): ids[v[f]] = k
    out = {"at": datetime.now(timezone.utc).isoformat(timespec="minutes"), "ids": ids}
    safe("channel", lambda: youtube.channel_full()["statistics"], out)
    m = "views,engagedViews,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,comments,subscribersGained,subscribersLost"
    safe("per_video", lambda: q(m, "video", sort="-views"), out)
    safe("by_day", lambda: q("views,estimatedMinutesWatched,subscribersGained", "day"), out)
    safe("content_type", lambda: q("views,engagedViews,estimatedMinutesWatched,subscribersGained", "creatorContentType"), out)
    safe("traffic", lambda: q("views,estimatedMinutesWatched", "insightTrafficSourceType", sort="-views"), out)
    safe("country", lambda: q("views,estimatedMinutesWatched", "country", sort="-views", maxr=15), out)
    safe("subscribed", lambda: q("views,averageViewDuration", "subscribedStatus"), out)
    safe("age_gender", lambda: q("viewerPercentage", "ageGroup,gender"), out)
    safe("device", lambda: q("views", "deviceType", sort="-views"), out)
    longs = {vid: k for vid, k in ids.items() if k[:2] in ("L-", "S-")}
    per_src, ret = {}, {}
    for vid, k in ids.items():
        try:
            per_src[k] = q("views", "insightTrafficSourceType", f"video=={vid}", sort="-views")
        except Exception as e:
            per_src[k] = str(e)[:200]
    for vid, k in longs.items():
        try:
            ret[k] = [(r["elapsedVideoTimeRatio"], round(r["audienceWatchRatio"], 3), round(r["relativeRetentionPerformance"], 2))
                      for r in q("audienceWatchRatio,relativeRetentionPerformance", "elapsedVideoTimeRatio", f"video=={vid}")][::5]
        except Exception as e:
            ret[k] = str(e)[:200]
    out["traffic_per_video"], out["retention_long"] = per_src, ret
    safe("reach", lambda: reach(out), out)
    (ROOT / "data/analytics.json").write_text(json.dumps(out, indent=1))
    print(json.dumps({k: out[k] for k in ("channel", "content_type", "traffic")}, indent=1))

if __name__ == "__main__":
    main()
