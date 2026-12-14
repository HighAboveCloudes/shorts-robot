# Growth playbook (study of 2026-12-14)

Why the channel isn't growing, and the rules that fix it. Read before choosing a story, a title, a thumbnail or a Short.
Upload mechanics are in YOUTUBE.md, story craft in STORY.md, sound in SOUND.md. Sources at the end. Re-check every 3 months.

## 1. Where we stood (data, 2026-12-14, channel 6 days old)
- 27 subscribers, 16.2k views and 36 watch hours in 28 days.
- **Shorts:** 96% of views come from the Shorts feed, at about 1k views each. That is the size of YouTube's seed test, not a plateau. **Stayed to watch 45.5%, swiped away 54.5%** (healthy is 70% or more staying). About 1 subscriber per 1k views. Subscribers watch almost nothing: 12 of 8.8k views.
- **Long videos:** 345 impressions, **2.3% CTR**, 19 views, 2:16 average view duration. No search traffic. Titles had no names and used km.
- **Audience:** US 62% (then IN, CA, GB). Male 13-17 20%, male 25-44 33%. Mobile 79%, TV 6.5%.
- **Diagnosis:** one channel serving two audiences. Templated motivation Shorts bring viewers who never watch the survival stories, and the long videos get almost no clicks when tested.

## 2. Monetization math (YouTube Help 72851, 12843009)
- **Now:** 1,000 subscribers plus either 4,000 long-form watch hours in 12 months or 10M Shorts views in 90 days. Shorts-feed watch time does not count toward hours.
- **From Feb 1, 2027 (new applicants):** 1,000 subscribers plus either **8,000 hours in 365 days or 20M Shorts views in 90 days**. AIR, not YouTube, says applications in by Jan 31, 2027 are judged on the old bar.
- **Fan-funding tier:** 500 subscribers plus 3,000 hours or 3M Shorts views in 90 days. Unchanged, but no ad revenue.
- **Our realistic path is long-form watch hours.** 8,000 h is about 100k views at a 5-minute average: one hit story plus a library of 30-50 stories. Shorts at about 1k views each make about 270k views per 90 days, roughly 75x short of 20M.
- **Review is channel-level.** Reviewers look at the main theme, most-viewed videos, newest videos, the biggest share of watch time, metadata and the About section. Meeting the numbers does not guarantee approval.

## 3. The inauthentic-content rule (what kills monetization)
- **Not monetizable (YouTube Help 1311392):**
  - "Image slideshows, templated storylines, or scrolling text with minimal or no narrative, commentary, or educational value."
  - "AI-generated content made with generic or unoriginal templates giving the impression of mass production."
- **Fine:**
  - The same intro and outro, if the bulk of each video differs.
  - "Using AI to visualize a unique character and narrative."
  - AI used to edit scripts or make backgrounds.
- YouTube is testing a pop-up that asks viewers whether a video feels like AI slop.
- **Our rule:** every upload carries a unique, researched narrative. No near-identical template Shorts. The stickman motivation template (same frame, only the text changes) is the riskiest thing on the channel. It was shelved on 2026-12-14 (one-lane switch); before the YPP application, make those Shorts private.

## 4. How distribution works
- **Shorts:** each Short is shown to a seed audience, and the viewed-vs-swiped split decides whether it widens.
  - Community benchmarks (not from YouTube): staying 70% or more is OK, 80% or more is strong.
  - Average % viewed should be 80% or more for Shorts under 35 s.
  - Likes per view: 3-5%.
- **Views vs engaged views:** a view counts from the first frame. Engaged views ("watching past the initial seconds") drive recommendations and YPP.
- **Shorts history is kept apart from long-form recommendations** (YouTube). Shorts viewers don't become long viewers by themselves. Only the Related video link, the channel page and shared topic interest connect the two.
- **Long videos:** YouTube tests them with browse and suggested impressions. Low CTR stops the test.
  - Old videos can resurface later.
  - A new thumbnail, an end screen on a newer video, or a Community post restarts impressions (Todd Beaupre, YouTube).
  - **Never delete underperformers. Repackage them.**
- **Recommendation signals (YouTube):** watch and search history, subscriptions, likes, dislikes, "not interested", "don't recommend channel", and satisfaction surveys.
- **Search ranking (YouTube):**
  - Relevance: title, description and tags match the query.
  - Engagement: watch time for that query.
  - Quality: expertise and trust.
  - **A new channel's first dependable traffic is search.** Famous survival stories are searched: "Juliane Koepcke" has 2.5M- and 2.4M-view results.

## 5. Packaging: titles and thumbnails
- Pros spend about 30% of their time on idea, title and thumbnail. Paddy Galloway's case: 2-3K views went to about 1M from that shift alone.
- **The niche formula** (How to Survive Show, 2.1M subscribers, 17-27 min videos): **"[Hook]: The [Name] Story"**.
  - "She Fell 10,000 ft And Survived The Jungle: The Juliane Koepcke Story": 2.4M
  - "She Fell 33,000 Feet and Survived: The Vesna Vulovic Story": 1.1M
  - "Trapped In a 30-Inch Oil Pipe: The Paria Diving Tragedy": 934k
  - "Why They Didn't Survive: The Kursk Submarine Tragedy": 920k
- **Other proven shapes:**
  - "Day by Day" / "Hour by Hour" (Infographics Show, 15M subscribers).
  - Superlative plus a dark category (Paint Explainer, 2M subscribers, crude MS-Paint art, so art quality is not the bottleneck).
  - "Trapped in X for 1 Year (Full Story)".
- **Our rules:**
  - Put the person's or event's name in the title, for search.
  - Use **US units** (feet, miles, °F). 62% of viewers are American.
  - Keep titles to 70 characters or fewer, with one curiosity gap.
  - Thumbnail text: 2-4 words that **add to** the title, never repeat it.
  - Thumbnail image: one dramatic image with a human figure, high contrast, readable at 160 px. No gore.
  - Write 10 or more title options. Push to the most exaggerated version, then pull back to the true one. Ask: "would I click this over the How to Survive Show video next to it?"
- **Test & Compare** (needs advanced features): up to 3 titles and/or thumbnails. **The winner is picked by watch time.** Put variants in `youtube.title_tests`.
- **Thumbnails and Shorts covers, v2 (study 2026-12-14: How to Survive Show, The Infographics Show, YouTube Help 12340300, MrBeast, Paddy Galloway).** Made automatically for every video by editor/src/Poster.tsx:
  - **One huge face with one readable emotion** (shock, scared, determined) in front of the danger (the sky, the sea, the bear). The character fills about half the frame. The emotion earns the click, not the drawing quality.
  - **2-4 huge words:** condensed white type, black outline, **one accent word in yellow**. A number beats a word ("1 OF 92 SURVIVED", "133 DAYS ALONE").
  - **Glance test:** readable at 170 px wide (phone feed size). If it needs a second look, it fails.
  - **Long videos** (1280x720, `ThumbToon`): the script's `thumb` gets `hero` (the lead: who, face, pose; pose `panic` for fear), `poster_bg` (the story's most dangerous background), `text`, `accent` and `side` (where the words go).
  - **Shorts** (1080x1920, `ShortCover`): every trailer and clip gets a `cover`: {text, accent, hero, bg}. A red TRUE STORY tag and the words at the top, the face in the middle, nothing important in the bottom 20%. post.py sets it once YouTube has processed the Short.
  - **Never:** gore or wounds (C-L004a is a wound clip, so its cover shows her face, not the wound), stray caption words, more than 4 words, two accent colours, a small figure.
- **Thumbnail CTR on a Short is not the score.** The Shorts feed shows no thumbnail, so a Short's "thumbnail impressions" only count shelves, search and the channel page (T-L004: 9 impressions at 0% is noise). A Short lives on **stayed-to-watch % and average view duration**. T-L004 had 415 views at about 21 s each out of ~55 s, so fix the middle of the Short (close-ups, acting), not only its cover.
- **Update old thumbnails** when a better one exists (YouTube Help): run `covers.yml` (ids; apply=no renders them to branch `covers` for review; apply=yes sets them and keeps the old one as out/old-<id>.jpg; optional `retitle`).
- **CTR check:** in Studio > Analytics > Reach, read CTR from Browse and Suggested 24-48 h after publishing. A long video under 4%: change the thumbnail first, then the title.

## 6. Retention for long videos
- **0-7 s:** confirm the click. Show exactly what the title and thumbnail promised.
- **About 10 s:** make it personal (who, how old, why we care).
- **15-30 s:** state what we are waiting for, and promise it. If viewers leave in the first 30 s, the packaging promised something else.
- Re-hook at every chapter. Use open loops and number counters.
- **Length:** the niche leader runs 17-27 min and we run 11-14. Go longer only when the story has the material; never pad.

## 7. Shorts craft
- The viewer decides in 1-2 s. Frame 1 needs motion plus the payoff line, also spoken in 5-10 words. No logo, no intro, no static title card.
- **Loop:** the last frame should look like the first, so replays are seamless.
- **Safe zone:** keep text out of the bottom ~18% (title, channel, subscribe) and the right ~12% (like/comment/share buttons). Checked on the live T-L004 at phone size: captions at y 1430-1560 of 1920 stay clear; the side padding is 130 px so long captions miss the buttons.
- **The middle must move (2026-12-14):** T-L004 kept viewers ~21 s of ~55 s. TrailerToon now pushes in 1.3x on the characters, cuts to automatic close-ups, and a scene that was only a text card keeps the last picture (black frames make people swipe). Next lever: close-ups for crawl/lie/hang poses.
- **Funnel Shorts** (to long videos) must be clips of the same story, with Related video set. Trailer v3 in TrailerToon.tsx does this: the hook is spoken over the thumbnail scene, a big 1:1 window follows the characters, and the call to action appears only at the end.

## 8. Ad safety for survival stories (YouTube Help 6162278)
- **Fully ad-friendly:**
  - "Coverage of tragedies involving one or more deaths... with limited or no display of violent acts or their results."
  - Loss of life discussed without exploiting it.
- **Limited ads:**
  - Graphic details of tragedies.
  - Dramatized severe injuries (**animation counts as dramatized**).
  - Bodies with obvious injury.
- **No ads:** heavy blood or gore (e.g. an amputated limb, severe burns), or videos where shock is the whole purpose.
- **Titles and thumbnails count too.** Imply, don't show: no blood, wounds or bodies on screen. Mention injuries briefly in words. Cut away at the moment of death or injury. Extra care for Aron Ralston, the Andes crash and similar stories.

## 9. Channel identity
- One channel, one audience. Galloway's 80% rule: about 80% of uploads for the core audience, about 20% experiments. Unrelated niches split the audience.
- Name, About, banner and newest uploads must all say the same thing. YPP reviewers read them.

## 10. Next levers
- **Full Story compilations:**
  - One Year Inside (46k subscribers): 10-min parts got 40-160k views each, but the 48-min "Full Story" got **5.3M in a month**.
  - For us: once 4 or more stories are out, a 45-60 min "N True Survival Stories" compilation. It suits TV viewers and builds big watch hours. It's our own content, so allowed.
- **Sequels and series:** if a story clears 1.5x the median, make a related one (same disaster type, same place).
- **Auto-dubbing / multi-language audio:** YouTube says creators using it get over 25% of watch time from other languages. It's gated by advanced features; check Studio after verification.
- **Upload rhythm:** 2-4 long videos a week is the sweet spot (Metricool 2026). Test frequency by views per viewer (Beaupre).

## 11. Review loop (Claude, weekly or when asked "where are we")
1. `gh workflow run insights.yml`, then read `data/analytics.json`. It also refreshes daily inside the robot. For impressions and CTR, use Studio, or enable the YouTube Reporting API in project 303777445581.
2. **Shorts:** check stayed-to-watch % per Short. Under 70% means fix the first frame and first line.
3. **Long videos:** check impressions, CTR, AVD and traffic sources. CTR under 4% means repackage. A big drop in the first 30 s means fix the hook. Search share should grow.
4. Double down on outliers (1.5x the median or more). Never delete.

## Sources (read 2026-12-14)
- **YouTube Help:**
  - 72851 (YPP), 12843009 (2027 YPP update), 1311392 (monetization policies)
  - 6162278 (advertiser-friendly content), 16090438 (search), 16089387 (recommendations), 16391400 (A/B tests)
  - blog.youtube "engaged views explained" (Aug 2026)
- **Channels (live data):** youtube.com/@HowToSurviveShow, youtube.com/@OneYearInside, YouTube search "Juliane Koepcke"
- **Analysis:**
  - OutlierKit channel pages (The Paint Explainer, The Infographics Show, The Stickman Survives); BecomeViral Infographics Show case study
  - Paddy Galloway transcripts (thetranscriptdesk.substack.com, colinandsamir.com); Todd Beaupre / Rene Ritchie (vidIQ via rosetta.to)
  - 1of10 Shorts analytics, OutlierKit Shorts algorithm, Metricool (2027 YPP, long-form study), AIR Media-Tech timeline, Engadget (AI slop policy, Aug 2026)
- **Our own data:** data/analytics.json, plus YouTube Studio Content tab on 2026-12-14.
