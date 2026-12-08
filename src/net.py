"""Tiny HTTP helpers (standard library only, so the robot has fewer things that can break)."""
import json, urllib.parse, urllib.request

def request(method, url, data=None, headers=None, params=None, raw=False, timeout=300):
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    body = None
    headers = dict(headers or {})
    if isinstance(data, (dict, list)):
        body = json.dumps(data).encode(); headers.setdefault("Content-Type", "application/json")
    elif isinstance(data, bytes):
        body = data
    elif isinstance(data, str):
        body = data.encode()
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            content = r.read()
            return (r, content) if raw else (json.loads(content) if content else {})
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {url.split('?')[0]} -> {e.code}: {e.read().decode(errors='replace')[:800]}") from None

def form(url, fields):
    return request("POST", url, data=urllib.parse.urlencode(fields), headers={"Content-Type": "application/x-www-form-urlencoded"})
