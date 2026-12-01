---
inclusion: always
---

# Sound: Histor

> Read this before changing sound. Effects code is in `src/lib/sound/`; playlist code is in `src/lib/landing-music.ts` and `src/lib/story-music.ts`.

## The rule

Every effect is a real MP3 except the generated pen scratch. Effects are imported from owner-provided source recordings into `public/audio/sfx/` and credited on `/credits`. Narration and music are also shipped MP3 files. Keep the mix quiet. One thing should hold attention at a time.

The legacy Web Audio music engine remains disabled through `MUSIC_ENABLED = false`. That does **not** turn off the live playlists: the landing and story playlists use `LandingMusic` with HTML audio elements and are active when the reader enables sound and begins the relevant experience.

## The sound plan

- The play choice is the first sound-unlocking gesture on a new case entry. The hook then plays its own narration when clips exist.
- Hook and question moments emit `question` and `question-pulse` events. Chapter headings use the generated pen scratch. Paragraph text and image crossfades have no effect sound.
- The file reader uses its configured open, pickup, page-turn, pin, and drop moments. Controls whose action already has a sound use `data-ui-sound="off"` to avoid a second click.
- Cards, popovers, and guides use the click and typewriter moments. Stamps emit `stamp-hit`.
- The case Sound control governs effects, narration, landing music, and story music. The reader can change its remembered volume in the popover.

## The engine

`SoundEngine` creates one AudioContext after the first user gesture. It loads and decodes the effect samples once. Browsers without Web Audio simply have no effects. The engine owns effect buses, focus mixing, loops, the visible-tab fade, and the master effects control.

Components emit moments through `src/lib/story-events.ts`; `sound-map.ts` maps those moments to samples. Tune levels, tiers, throttles, and cooldowns in `src/lib/sound/levels.ts`, not in components.

The header Sound icon toggles sound. The popover opens on fine-pointer hover or focus, and by long press on touch. A reload can show the sound-unlock hint until the first gesture. The hook and story do not wait for sound before continuing.

## Effect files

`npm run sfx:import` converts files from `~/histor-media/sfx/` or `HISTOR_MEDIA` to MP3s in `public/audio/sfx/`. It trims leading silence, loudness-matches, and fades the file edges.

The generated pen scratch in `src/lib/sound/scratch.ts` is the only non-file effect. Use it for writing, including story headings, signatures, and written legend notes.

| Sample | Use |
| --- | --- |
| `click`, `typewriter-key`, `typewriter-ding` | UI and typed copy |
| `question`, `question-pulse` | Hook and question |
| `stamp` | Stamp moments |
| `room-tone`, `murmur`, `heartbeat` | Desk and verdict loops |
| `file-pickup`, `file-open`, `pin`, `file-drop` | File actions |
| `eye`, `creak`, `jump-sting` | Rare dread moments |

The pen is throttled to `SOUND.penTicksPerSecond`; typewriter keys are throttled to `SOUND.typeKeysPerSecond`. The effects engine varies repeated supported samples slightly and applies category cooldowns.

## The mix

The priority order is voice, stamp, dread, question, file, writing, UI, then loops. A higher priority moment dips lower tiers through `MIX.focusDuck`. Narration holds that focus for the whole clip.

Room tone belongs to the desk. Murmur reduces it while ghost lines are visible. The question loop follows the final question. The verdict heartbeat follows a final-theory hover. The mixer limits concurrent dread sounds and caps one-shot voices.

## Music

The landing playlist comes from `src/landing/music.ts` and the Mary Celeste story playlist comes from `src/lib/music-library.ts`. Both stream shipped MP3 files through `LandingMusic`.

- Landing music starts only when the landing music button is pressed. It starts on a random track, then continues in order and crossfades.
- Story music begins after a case hook ends, if the case has tracks and effects are on. It uses the same random-first, ordered playlist behavior and ducks under narration.
- The landing and story levels are `LANDING_MUSIC_VOLUME` and `STORY_MUSIC_VOLUME`, both 0.15. The result level is 0.1.
- Missing or empty playlists remain silent without errors.
- `npm run music:import` creates MP3 files and updates `src/lib/music-library.ts` from the landing and per-case source folders and their credits.

## Narration

`VOICE_LIBRARY` currently contains a complete Mary Celeste set: hook lines, five chapter-title clips, every story paragraph, and the central question. The files are in `public/audio/voice/mary-celeste/` and carry the Gemini 3.8 Flash TTS, Riko credit.

`HookScreen` plays a hook clip with its line. `use-scroll-player.ts` lets narration lead Play the story through the visible title and paragraph units; without a clip or with sound off, it uses reading-time fallback. Read at my own pace does not start narration unless the reader starts playback or uses a listen control. One narration clip plays at a time and ducks the music.

`npm run voice:generate <case>` imports hand recordings when present or generates missing clips, then updates `src/lib/voice-library.ts`. Do not commit the source WAVs or the API key.

## Quality bar

- No sudden loud moment except the stamp and the legend-trust jump sting.
- Fade file edges and gain changes. Do not let repeated sounds machine-gun.
- Keep CPU bounded with the voice cap, throttles, and only active loops.
- Under reduced motion, sound remains available after the reader’s action. Do not start narration or music merely because the page loaded.

## Testing

Sound tests use the fake AudioContext in `src/test/fake-audio.ts`. Run the suite after changing samples, mappings, levels, loops, narration, or playlist behavior.
