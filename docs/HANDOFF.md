# Shorts Robot: full handoff (Dec 11, 2026)

Paste this into a new Claude chat to continue. Repo: github.com/HighAboveCloudes/shorts-robot (PUBLIC; needed for the Instagram upload fallback). Copy in repo: docs/HANDOFF.md. Laptop-side details: Desktop\cloudes plan\ai-video\HANDOFF.md

## Goal
A $0 automated channel for the owner (a student). It makes motivation Shorts/Reels plus daily long videos, posts them to YouTube (Instagram dropped 2026-12-14; see docs/YOUTUBE.md), and improves from analytics. The owner wants viral, professional, no mistakes, token-efficient.

## Accounts and secrets
- YouTube "Becoming Unstoppable" (handle still @smoothrelaxatior; suggested @unstoppable.dayone). Instagram @unstoppable.dayone.
- Secrets live only in GitHub repo secrets (YT_*, IG_*, PEXELS_API_KEY, PIXABAY_API_KEY, CF_ACCOUNT_ID, CF_API_TOKEN). Never print or paste them.
- Owner TODO:
  - Phone-verify at youtube.com/verify (needed for custom thumbnails).
  - Laptop: sleep "Never" when plugged in, lid "Do nothing".

## Results so far
- Shorts: day 1 1.5K views, day 2 800, day 3 450. About 4,500 YouTube views total, 11+ subscribers. Best retention about 52% stayed to watch.
- First long video L-001 (Shackleton) posted Dec 11: youtu.be/_hyDoN5Me_0

## Cloud (GitHub Actions)
- **Daily video workflow** (daily.yml, id 445521017):
  - cron */15 plus a gate job (src/slots.py).
  - Inputs: dry_run (default TRUE), script, only, auto.
  - Real catch-up run: dry_run=false auto=true (posts only what is due).
  - A dry run pushes a preview strip to the `previews` branch plus an mp4 artifact (14 days). Timeout 150 min.
- **Slots** (config.json, UTC):
  - 13: youtube
  - 17: youtube
  - 22: youtube
  - 0: youtube_long
  - min_gap 2.5 h
- **GitHub cron is unreliable.** The laptop's 15-minute wake-up task fixes this.
- **Shorts** (build.py, Short.tsx, Explainer.tsx):
  - Kokoro am_onyx, our own generated music and SFX, -14 LUFS.
  - Queue order: scripts/queue first (`post_on` = that date only, then name order), scripts/backlog as fallback.
  - Topics of the day: t-1211 to t-1215. Proven hooks: x-001 to x-010 (x-001 and x-002 posted).
  - Placeholders {days_left}, {year} and {next_year}.
- **Long videos** (longform.py, Long.tsx), 16:9:
  - Chapter cards, number cards, subtitles, chapter timestamps in the description.
  - Scene fields:
    - `footage`: Pexels/Pixabay with a relevance filter.
    - `image_prompt`: Cloudflare FLUX, free, about 190 images a day.
    - `clip_prompt`, `use_clip` or `animate`: use a laptop clip.
    - `chapter`, `card`.
  - Laptop assets come from release `clips-<id>`: `img-<i>.jpg` (any scene) and `clip-<i>.mp4` (only scenes with a clip flag).
  - Script fields:
    - `voices` {"D":"am_michael"} with lines like "D: text": a separate voice per character.
    - `thumb` {"shot","text","accent"}: thumbnail, made by Thumb.tsx and set after upload.
    - `look`: a shared image-style prefix.
    - `post_on`: posting date.
- **Instagram:** Graph v24, resumable upload with a public-release-URL fallback, max 5 hashtags. The insights permission is missing.

## Long-video test: 7 days, alternating formats
- Dec 12: L-002 Apollo 13 (history)
- Dec 13: S-001 drama (janitor)
- Dec 14: L-003 Wilma Rudolph
- Dec 15: S-002 drama (old man at the gym)
- Still needed: L-004 for Dec 16, S-003 for Dec 17, and so on, all with `post_on`.
- **Judging, at 72 hours:** CTR, average % viewed, views. The format that wins 2 of 3 goes all-in. If drama wins, consider a separate drama channel (the owner creates it).
- **Drama formula** (from Nightfall Drama, 16M views):
  - Photoreal stills of the same characters, a new shot about every 4 s, slow zoom, some animated shots.
  - Cold open shows the climax. Narrator plus character voices.
  - Arc: humiliation → kindness → reveal → payback → lesson. The title tells the whole story.

## Laptop (RTX 5070 Laptop 8 GB, 32 GB RAM; everything in Desktop\cloudes plan\ai-video)
- ComfyUI v0.48 with LTX-Video 2B: about 50 s per 5 s clip. Good at people, rooms and nature; bad at machines, logos and text.
- Image model: Z-Image Turbo nvfp4 (Apache-2.0), downloading Dec 11.
- Tasks:
  - AIVideo-Nightly-Clips (20:00): runs nightly.ps1 on the next 2 unposted long scripts and uploads to release clips-<id>.
  - AIVideo-Post-Wakeup (every 15 min, hidden).
- Outside the folder: Git and GitHub CLI (logged in).

## Rules
- No reposting others' content. No copyrighted trending songs (the owner may send YouTube Audio Library tracks).
- Ask before irreversible steps. Keep secrets and emails private. Downloads stay inside "cloudes plan".
- Be honest about free-tool limits.

## Growth system (2026-12-14)
- **docs/GROWTH.md** is the growth playbook: diagnosis, monetization math, packaging formula, Shorts first frame, ad safety and the review loop.
- **Insights:** `src/insights.py` writes `data/analytics.json`: per-video metrics, traffic sources, retention, audience. It runs once a day inside the stats step, or by hand with `gh workflow run insights.yml`. CTR and impressions need the YouTube Reporting API enabled in project 303777445581; until then, read them in Studio.
- **Trailer v3:** a spoken cold open (`start_lines`) over the thumbnail scene, a 1:1 scene that follows the characters, and the call to action only at the end. Chapter cards are dropped.
- **Clip Shorts:** `scripts/queue/C-*.json` with `clip_of` are moments cut from a posted long (`ranges`, `start_lines`, `end_lines`). Their `post_on` means "not before", and they never post before their long. They open on their own first scene, or on `open_from` (a scene index in the long) when that frame is stronger. Each ends with "Full story on our channel. Subscribe for the next one."
- **One lane (owner approved 2026-12-14):** the channel is survival stories only. 47 stickman Shorts moved to `scripts/shelved` (not deleted). Shorts post 2 a day (17 and 22 UTC), only clips and trailers. `slots.py` skips a Shorts slot when every script is posted, so an empty queue doesn't start failing runs.
- **Rebrand (done 2026-12-14):** `rebrand.yml` set the About text, keywords, banner "TRUE SURVIVAL STORIES · ILLUSTRATED", the logo watermark (subscribe button on desktop), and search titles for L-001, L-002 and L-004.
- **Look v3 (2026-12-14, owner asked for pro thumbnails and no "AI slop" look):**
  - Every Short gets a custom cover (`ShortCover`, script `cover`), set by post.py once YouTube has processed it. Long videos get `ThumbToon` (script `thumb.hero`/`poster_bg`). Rules: GROWTH.md §5.
  - Characters v3 in Toon.tsx: expressive faces, hands, shading, idle acting. LongToon adds automatic close-ups (cam `face`), scene light and film grain. Rules: STORY.md (Characters).
  - `stills.yml` now also renders the story's thumbnail and all its covers (branch `stills-<ID>`). `covers.yml` re-renders and sets thumbnails on live videos (apply=no to review first; the old one is backed up on branch `covers`).

## Next steps
1. **Runway:** clips run out after Dec 21 and the last queued long (L-007) posts Dec 20. Before Dec 22: new long stories (L-008+) with 3-4 clips each, or the compilation.
2. After the channel is verified (advanced features), the owner:
   - Sets Related video on every trailer and clip.
   - Runs Test & Compare with `title_tests`.
3. Next long stories:
   - Choose by search demand (a famous name or event), following GROWTH.md §5.
   - After Dec 20, add a 45-60 min "Full Stories" compilation of L-004..L-007.
4. Weekly review: GROWTH.md §11.
5. Before applying for YPP: make the templated stickman Shorts and the off-theme long videos private (owner approval), so the reviewer sees one clear theme.
