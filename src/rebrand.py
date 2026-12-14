"""One-lane rebrand (docs/GROWTH.md §9): channel About + keywords say "true survival stories", and the live long
videos get search-first titles (the person's or event's name, US units). Run only with the owner's OK:
gh workflow run rebrand.yml"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import youtube
from net import request

DESCRIPTION = """True survival stories, illustrated.

Plane crashes, shipwrecks, frozen islands and mountains: real people who were left with almost nothing and refused to give up. Every story is a real event, told from the first moment to the last.

A new full story every other day, plus short clips from each story.

Becoming Unstoppable: the true stories of people who would not quit."""
KEYWORDS = ('"survival stories" "true stories" "true survival story" "plane crash survivor" "lost at sea" '
            'mountaineering shipwreck history "animated story" "never give up"')

# video id -> (new title, first line added to the description for search)
RETITLE = {
    "_hyDoN5Me_0": ("28 Men Trapped in Antarctica: The Shackleton Endurance Story", "The true story of Ernest Shackleton and the Endurance."),  # L-001
    "k2rbNHFdygA": ("Apollo 13: Their Spaceship Exploded 200,000 Miles From Earth", "The true story of Apollo 13."),  # L-002
    "zCljuFV8tR8": ("The Girl Who Fell Nearly 2 Miles Into the Amazon: Juliane Koepcke", "The true story of Juliane Koepcke, the only survivor of LANSA Flight 508."),  # L-004
}

def retitle(vid, title, first_line):
    it = request("GET", "https://www.googleapis.com/youtube/v3/videos", headers=youtube._auth(),
                 params={"part": "snippet", "id": vid})["items"][0]
    sn = it["snippet"]
    desc = sn.get("description", "")
    if not desc.startswith(first_line):
        desc = first_line + " " + desc
    body = {"id": vid, "snippet": {"title": title, "description": desc, "tags": sn.get("tags", []), "categoryId": sn["categoryId"],
                                   "defaultLanguage": sn.get("defaultLanguage", "en"), "defaultAudioLanguage": sn.get("defaultAudioLanguage", "en")}}
    request("PUT", "https://www.googleapis.com/youtube/v3/videos?part=snippet", headers=youtube._auth(), data=body)
    print("retitled", vid, "->", title)

def main():
    youtube.CHANNEL_DESCRIPTION, youtube.CHANNEL_KEYWORDS = DESCRIPTION, KEYWORDS
    youtube.set_branding(sys.argv[1] if len(sys.argv) > 1 else None)
    for vid, (title, first) in RETITLE.items():
        assert len(title) <= 70, title
        retitle(vid, title, first)

if __name__ == "__main__":
    main()
