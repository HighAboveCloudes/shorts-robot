# YouTube playbook (YouTube only since 2026-12-14; Instagram dropped)

Read this before writing a script, a title or a thumbnail. **Growth rules (why we stalled, packaging formula, US units, ad safety, monetization math) are in docs/GROWTH.md; read it first.** Sources: vidIQ "Horrible YouTube Upload Mistakes That Kill Small Channels", YouTube Help (Test & Compare), YouTube Data API docs, creator retention guides. Re-check yearly.

## What YouTube rewards
- **Watch time and viewer satisfaction**, not clicks alone. YouTube's own title/thumbnail test (Test & Compare) picks the winner by watch time, not CTR.
- **Session time.** If viewers leave YouTube after our video, it hurts the whole channel. Always send them to another of our videos at the end.
- **Packaging first.** Title + thumbnail decide whether anyone sees the video at all. Small changes can have outsized effects.

## Packaging (every video)
- **Title:** under about 70 characters so it isn't cut off on phones. Build a curiosity gap (a question in the viewer's head) that the video answers, never a lie. Write 3 or more options and pick the strongest. Put 2–3 variants in the script under `youtube.title_tests` for the owner's Test & Compare.
- **Thumbnail:** one subject, 1–3 big words that add to the title (don't repeat it), high contrast, readable at phone size (about 160 px wide). Check it against competitors in search and home before publishing. Shorts get a custom cover too (GROWTH.md §5).
- **Description:** the first 2 lines matter most (they show in search). Hook plus the key names and keywords. Then chapters, then the playlist and subscribe footer (added automatically).
- **Hashtags:** 3 relevant ones in the description. The first 3 show above the title.
- **Tags:** 5–10 accurate tags, no spam. They only help with spelling and context.
- **Category:** the closest fit. True stories (L-) are Education 27, drama (S-) is Entertainment 24, Shorts are People & Blogs 22. Set automatically.

## Retention (script and edit)
- **Hook in the first 5–30 s:** open on the most dramatic moment and raise a question. Don't answer it early. No channel intro, no "in this video".
- **Open loops:** tease what's coming ("We'll come back to that", "For ninety-one of them, it would be their last flight").
- **Structure like a story:** hook → rising action → climax → resolution → lesson. Re-hook at every chapter.
- **Phone first:** 70%+ watch on phones. Keep text big, one idea per screen, subtitles on.
- **End:** say out loud which video is next and why, in the last 20 seconds. Never end on a goodbye.
- **Sound:** follows docs/SOUND.md.

## Upload settings (automatic in src/post.py, config.json "youtube_rules")
- Upload as **private with a scheduled publish**: 2 h later for long videos, 20 min for Shorts. YouTube needs that time to process HD/4K and run its checks, so viewers never get a blurry 360p first view.
- Language en, audio language en. Made for kids: no. Altered/synthetic content: only if realistic (`ai_realistic`). Embeddable, public stats.
- **Custom thumbnail** (the channel is phone-verified).
- **Exact captions:** an .srt built from our narration timings, uploaded with the video (400 quota units, long videos only).
- **Playlist** by type (long stories, drama, Shorts), created automatically, so viewers keep watching (session time).
- **Description footer:** playlist link + subscribe link (`?sub_confirmation=1`).
- **First comment** from the channel: a question that starts the conversation. If the video is still private, it's retried on the next run.
- **Quota:** about 1,600 per upload + 400 captions + about 150 extras. Our 3 Shorts + 1 long a day is about 7,500, under the 10,000 daily limit.

## Only the owner can do these (no API exists), in YouTube Studio
1. **Settings → Upload defaults → Advanced settings:** tick "Allow remixing" (Shorts creators can clip us, which helps discovery). Set language English and category Education. Set the default comment setting to allow all.
2. **Each long video, Editor → End screen:** add "Best for viewer" + "Subscribe" (or "Import from video" to copy the last one). The narration already points to the next story.
3. **Each long video, after it's public:** pin our first comment (Comments → ⋮ → Pin).
4. **Each long video:** Test & Compare with the title/thumbnail variants in `youtube.title_tests` (the A/B button next to the title or thumbnail).
5. **Shorts, Edit → Related video:** link the matching long video. This turns Shorts views into long-video watch time.

## After publishing
- Check at 24 h and 72 h: CTR, average % viewed, views. Read the retention graph and fix the next script where viewers drop off.
- If CTR is low but retention is fine, change the thumbnail or title (or run a test). If retention is low, fix the hook and pacing in the next script.
