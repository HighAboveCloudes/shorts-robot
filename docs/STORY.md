# Story and character playbook (illustrated true stories)

The owner's winning format (Dec 2026): illustrated true survival stories, warm female narrator (af_heart), film sound (docs/SOUND.md), and a trailer Short for each video. Read this before writing a long script. Packaging and upload rules are in docs/YOUTUBE.md; growth rules (search-first titles with the name, US units, ad-safe depiction, compilations) in docs/GROWTH.md.

## Picking a story
- A real, well-documented person, against impossible odds, mostly **alone**, with a clear physical goal (get out, get home, get rescued). Survival works best: plane crash, mountain, ocean, Arctic.
- A **one-line premise that creates a question**: "His best friend cut the rope." "133 days alone on a raft." If you can't say it in eight words, pick another story.
- A visual setting we can paint (jungle, ice, ocean). Avoid stories whose main beat is gore, suicide or killing.
- **Facts:** check every date, number and name with at least two sources (Wikipedia plus one more). Round disputed numbers ("about", "nearly") or leave them out. Never invent dialogue or details. Write "one account says" when a detail is from a single source.

## Structure (about 14–16 minutes, 1,900–2,300 words)
1. **Cold open, 30–45 s:** start at the most desperate moment, present tense, no music, only the world's sound. End on a question or a stark image. Then "This is the true story of …" with the music coming in.
2. **Who they are, 1–2 min:** make us care fast. Give a personal reason (a son to save, a friend). Plant one detail that pays off later ("Remember him. He'll matter later.").
3. **Rising danger:** chain beats with **but / therefore**, never "and then". Each chapter ends on a small cliffhanger.
4. **The low point:** stop the music, use short sentences and silence. Let it breathe.
5. **The turn:** the decision or skill that saves them (the 20-minute targets, the rainwater trick, learning to shoot).
6. **Rescue / arrival:** swell the music. Give the real aftermath and what became of them.
7. **The lesson:** 3–5 lines, talking to the viewer ("Just pick the next rock."). Then point to the next video **out loud** in the last 20 s.
- Re-hook about every 60–90 s: a question, a "but", a tease ("Three times, rescue came close.").
- Put a DAY counter on screen whenever days matter, and use number cards for the key stats.
- Sentences should be spoken English: short, concrete, sensory. One idea per scene line. 1–3 lines per scene.

## Characters (editor/src/Toon.tsx)
- **Silhouette test:** each lead must be recognisable as a black shape at thumbnail size. Give them one unique feature: hair shape, a hat or hood, or a jacket colour. Examples: Joe has a red jacket and shaggy hair; Simon has a blue jacket and a yellow beanie; Ada has a fur-trimmed parka hood; Juliane has long blonde hair and a blue dress.
- **Colour coding:** the lead wears the most saturated colour in the frame. Supporting characters wear muted colours. Two characters who appear together must not share a top colour.
- **Real skin tones and clothes for the time and place.** Add new people to LOOKS (skin, hair, hairStyle, top, bottom, jacket, hat).
- **Faces carry the story.** Pick an expression for every figure in every scene (scared, pain, determined, sad, cry, happy, shock). Body poses: stand, walk, crawl, hang, climb, fish, sitground, kneel, lie, fall, point, wave, reach.
- Props tell the story without audio: `rope`, `raft`, `cat`, `seats`, `canoe`, and `hold` (axe, rifle, knife, fish, coil, can, paper...). `hurt` adds a splint. `torn` adds torn clothes. `pack` adds a backpack. `parka` adds the Arctic parka.
- **Sound-off test:** the main idea of every scene must read from the picture alone (setting + expression + prop + DAY badge).
- **v3 acting (2026-12-14), so nothing looks like frozen AI slop:** a standing character changes gesture every ~3 s by emotion (scared: hands up, then hands on head), tilts the head, glances around, blinks and breathes. Faces have irises, lids, teeth and tears; hands have thumbs; head and hair are shaded. Pose `panic` (both hands up) is for fear and shock.
- **Shot variety is automatic:** in a run of scenes on the same background, every second plain push-in becomes a **close-up on the lead's face** (cam `face`, longform.closeups). A scene that needs its own move keeps its `cam` (shake, left, right). To force a close-up, set `"cam": "face"`.
- **One picture, not stickers on a painting:** characters take the background's light (row `light`, from its mean colour, baked into their colours so it costs no render time).

## Backgrounds (laptop: ai-video\test\stories\bgtool.py)
- 18–24 per story. No people, no text. Painted storybook style. Keys starting with sky_, sea_, map_ or x_ get no "flat ground" phrase.
- After generating, check the contact sheet. Watch for: wrong era (jets in 1971, modern subs), ground or beach where there should be open water, strange objects. Regenerate or crop.
- Upload them as release clips-<ID> named bg-<key>.jpg. End scenes that show the next story need that story's background copied into the release.

## Trailer Shorts (scripts/queue/T-<ID>.json, rendered by TrailerToon)
- Cut the cold open (30–50 s) plus one spoken call to action. Format: 1080x1920, the hook in big text on top, the scene in the middle, big captions under it, and "▶ FULL STORY ON OUR CHANNEL" at the bottom.
- **Post it at the same time as its long video (owner rule, 2026-12-14).** post.py does this automatically: the run that posts L-<ID> also posts the Short whose `trailer_of` is L-<ID>, and both go public together. Set the trailer's `post_on` to the long's date. Shorts description links aren't clickable, so the owner sets **Related video** to the long video in Studio.

## Authoring
- Write the story as ai-video\test\stories\L0NN.py using dsl.py (F = figure, S = scene). Run it to produce the JSON (it prints the word count and estimated minutes).
- Dry run (daily.yml dry_run=true script=<ID>), check the preview strip and stills (stills.yml), then date it with post_on.
- Packaging is part of the script (GROWTH.md §5): `thumb` gets `hero`, `poster_bg`, `text`, `accent`; every trailer and clip gets a `cover`. stills.yml renders the story's thumbnail and all its Shorts covers next to the frames (branch `stills-<ID>`): check them at phone size before the story goes live.

Sources: [Creative Bloq: silhouettes](https://www.creativebloq.com/art/character-design/how-to-design-instantly-recognisable-characters-using-strong-silhouettes), [RocketBrush: shape language](https://rocketbrush.com/blog/shape-language-in-game-character-design-how-to-make-characters-readable-and-consistent), [Duolingo illustration guidelines](https://design.duolingo.com/illustration/characters), [1of10: storytelling techniques](https://1of10.com/blog/storytelling-techniques-top-youtubers-use-to-keep-viewers-hooked), [Cinema story mechanics for retention](https://videotoblog.ai/blog/youtube-retention-cinema-story-mechanics-show-intention-obstacle-cause-effect).

## Lessons from L-005..L-007 (2026-12-14)
- Always check stills (`stills.yml`, 6-12 scenes) before a full test build: cheaper, and catches pose and prop problems.
- Night scenes: the moonlit-centre `night` fx keeps characters readable; put leads near the centre of night shots.
- Hanging: `hang` pose, figure y about 760, rope ending about 140 so both hands grip it; the harness belt shows automatically.
- Big numbers (`visual: number`) count up, so a mid-scene frame shows a smaller number. That is expected.
- Thumbnails: the scene with `thumb` should show one lead with a scared face plus a 3-4 word line (L-005: "HE CUT THE ROPE").
- Trailers (`scripts/queue/T-<id>.json`): `ranges` pick the cold open plus the cliffhanger, ending before the answer. Posts together with the long (see Trailer Shorts).
- Clips (`scripts/queue/C-<id><letter>.json`, `clip_of`): 3-4 per story, the Shorts supply (2 a day). Each is one complete moment of 50-67 s with a hook: `start_lines` is the hook spoken in second one, `hook` (≤ 40 chars, US units) is the text on top, `open_from` picks a stronger first frame, and `end_lines` ends with the payoff plus "Full story on our channel. Subscribe for the next one." `post_on` is "not before": spread them so every day has two. Dry-run each one.
