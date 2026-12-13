# Sound rules for long videos (read before writing or editing a script)

Built from film sound practice (spotting sessions, diegetic ambience, silence before impact, pre-laps, documentary mix levels).
The code applies most of this automatically. A script author only marks the music cues.

## The rules
1. **Spot the music like a film.** Decide per beat: music on, low, or stopped. Don't play music wall to wall.
2. **Silence is a weapon.** Before a shock or a thriller beat, stop the music. Keep only the world's sound (ambience). The audience holds its breath, and the next hit lands harder.
3. **Never dead air.** An ambience bed (room tone, jungle, river, cabin hum) always runs under everything. True digital silence only for one deliberate "everything went dark" moment.
4. **Hear what you see (diegetic sound).** If a plane is on screen we hear engines. Rain on screen means rain on the track. Night means crickets. The code infers this from the scene background and effects.
5. **Pre-lap.** The next scene's ambience starts about 0.6 s before its picture, so cuts feel smooth and pull the viewer forward.
6. **Build, then release.** Push the music up (swell) into an emotional peak. Bring it back softly after a tense stretch, as relief.
7. **Levels.** Voice on top. Music about 12–20 dB under the voice (ducked further while speaking). Ambience about 20–26 dB under, louder for storms and falls. When the music stops, the ambience rises a little to fill the space.
8. **Warm stories:** felt piano and soft pads (`"music": "warm"`), quiet transitions (`"sfx": "soft"`), no booms.

## Script fields (scene level)
- `"music": "stop" | "cut" | "low" | "on" | "swell"`. Applies from this scene until the next cue. `stop` fades out in 0.4 s, `cut` is instant, `on` fades back in over 2 s, `swell` is louder for this scene and then back to normal.
- `"hit": "thunder" | "crash" | "boom"`: a one-shot sound at the start of the scene.
- `"amb": "<kind>"`: override the automatic ambience. Kinds: room, hall, street, airport, cabin, cabin_storm, storm_air, fall, jungle, jungle_night, rain, river, stream, polar, none.
- `"silence": true`: music and ambience both off for this scene (deliberate dead air).

## Automatic ambience
- **From the background name:** cabin → cabin, cabin+storm → cabin_storm, sky+storm/break → storm_air, sky/fall → fall, jungle/wreck/canopy/station/hut_inside → jungle, river/riverbank/caiman/hut/canoe → river, stream/creek → stream, home/lab/hospital/room → room, hall/school → hall, street/city → street, airport → airport, antarctic/ice/snow → polar.
- **From the effects:** `night` → jungle_night, `rain`/`storm` → rain layer added, `storm` → thunder synced to the lightning flashes, `searchplane` → a plane flying over, `debris` → crash hit.
- A falling character (pose `fall`) → wind roar.

## Spotting example (L-004, Juliane)
- Cold open: no music, only jungle. Music enters on "This is the true story…".
- "For ninety-one of them, it would be their last flight." Music stops on that line.
- Storm, lightning, breakup and fall: no music, only storm, thunder and wind.
- "Then everything went dark." Silence.
- Music returns softly at her father's lesson and swells on "One rule."
- Bodies and vultures, caimans and stingrays, the petrol: music stops.
- Relief beats (the hut, the men, the hospital, her father) swell.
