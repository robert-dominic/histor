---
inclusion: always
---

# Sound: Histor

> Read this before changing sound. All sound code is in `src/lib/sound/`: the effects engine, the narrator, and the app's music (`app-music.ts`, with the playlist player in `playlist.ts`).

## The rule

Every effect is a real MP3 except the generated pen scratch. Effects are imported from owner-provided source recordings into `public/audio/sfx/` and credited on `/credits`. Narration and music are also shipped MP3 files. Keep the mix quiet. One thing should hold attention at a time.

All audio is made in `src/lib/sound/`. No other file may create an `<audio>` or `<video>` element, call `new Audio()`, make an AudioContext, or play a media element itself. `src/lib/sound/__tests__/audio-audit.test.ts` fails on any such file, and `src/__tests__/sound-switch.test.tsx` checks at run time that every element and context comes from the sound system.

## One switch

The header Sound switch is the master over everything the app plays: effects, narration, music, and the legends' page turns. It is the engine's `effects` channel. On the landing and the plain pages (`/credits`, `/sources`, shared results, the fallback), the landing header's music button is the same switch.

- Off: the effects gate fades over `SOUND.toggleFade`, the narrator stops, the music fades out over the same time and pauses, and the held loops stop once the gate has faded. No effect fires and no audio element plays.
- On: the same track resumes and glides back to its bed level times the master volume; the loops of the current place return.
- The popover slider is the master volume. Effects, narration, and music scale with it, each keeping its own level.
- The engine's `music` channel is only a sub-gate for the Web Audio music side, and that gate sits under the master gate. Nothing plays through it now.

## The sound plan

- The play choice is the first sound-unlocking gesture on a new case entry. The hook then plays its own narration when clips exist, with no music under it; the music begins with the story.
- Hook and question moments emit `question` and `question-pulse` events. Chapter headings use the generated pen scratch. Paragraph text and image crossfades have no effect sound.
- The file reader uses its configured open, pickup, page-turn, pin, and drop moments. Controls whose action already has a sound use `data-ui-sound="off"` to avoid a second click.
- Cards, popovers, and guides use the click moment, and typed card text the typewriter (the desk guide's text is not typed, so it has no keys). Stamps emit `stamp-hit`.
- The ghost's appearance emits `eye`, the softest dread sample (a breath). In the legends room it emits `{ type: 'eye', room: 'legends' }`, the same breath at `MIX.legendsEye` of its level. Both go through the event table, so the switch mutes them.
- The header Sound switch governs effects, narration, and music on every page. The reader can change its remembered volume in the popover.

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

The app has one playlist, `APP_PLAYLIST` in `src/lib/sound/app-music.ts`: every track in `src/lib/music-library.ts`, from the landing and story folders alike, each with its credit. No case has music of its own, and a new case needs none. One `AppMusic` player, `music` in `src/lib/sound/index.ts`, plays it for the whole app. `App.tsx` connects it once with `startMusic()`.

- Music pages: the landing, the story, the legends volume, the report, `/credits` and `/sources`. Quiet pages: the desk (`/case/:id/files`, an open file included) and the verdict (`/case/:id/verdict`). These are the thinking pages, where only their own sounds play: the desk's room tone and its other loops, and the verdict's sounds.
- It plays while four things hold: the switch is on, a gesture has started the sound, the reader has asked for music, and no quiet page holds it (`useQuietMusic()`, `music.quiet()`).
- No music under the hook. The hook has its own sounds (its narration and tones), so while it plays, in either mode, `Case.tsx` holds the music quiet the same way a quiet page does: music already playing from the landing fades out over about 1.5s and pauses. The story asks for music the moment it begins, on the same signal that shows it (the hook's end or Skip starts the dissolve and mounts the story), not on the end of the fade. A timer fallback (`hookFallbackSeconds()` in `src/lib/story-pages.ts`, which waits on while the narrator is still speaking) starts it anyway if that signal never comes. A track paused under the hook fades back in from where it paused.
- Every music page asks for music (`useMusic()`): the landing, `/credits` and `/sources` as they open, the story once its hook has ended or been skipped (either mode) or at once on a reload, which skips the hook and starts the music with the first gesture, the legends volume and the report. So the music starts on its own: on the first gesture anywhere (a click, a tap or a key, the landing frames included), or when the switch is turned on, if no track has started yet. The shared result and fallback pages do not ask; they keep playing what is already playing. A direct arrival at a quiet page does not ask.
- The landing music button unlocks the sound with its own press (`data-sound-unlock="own"`), so a first press starts the music and does not read it as playing and turn everything off. Under reduced motion a gesture does not unlock the sound by itself; the play choice, the music button or the Sound switch does.
- On arrival at a quiet page the music fades out over about 1.5s, on its own timer, and pauses where it is. Back on a music page, the same track fades back in from that position: it does not restart or skip. With the switch off, nothing fades in.
- It is shuffled: every track once in a random order, then a new order that never starts with the track just played. It fades in over about 3s and crossfades as a track nears its end. That crossfade is the only time two elements sound together.
- It carries on across page changes without restarting. Leaving a page never stops it; only the switch and the quiet pages do.
- The level is `MUSIC_VOLUME`, 0.15. The report has no track of its own: `useCalmMusic()` glides the same playlist to `CALM_MUSIC_VOLUME`, 0.1, while the report is open and back afterwards.
- It ducks under narration. A stop always ends in a pause on its own timer, so a track cannot outlive its stop when no animation frame runs.
- An empty playlist remains silent without errors.
- `npm run music:import` converts the files in `histor-media/music/landing/` and every `histor-media/music/story/<folder>/` and writes them, with their credits, as one list to `src/lib/music-library.ts`. `/credits` lists every track.

## Narration

`VOICE_LIBRARY` contains a complete set for both open cases, the Mary Celeste and Jack the Ripper: hook lines, five chapter-title clips, every story paragraph (step), and the central question; the Ripper's hook also has a clip for its dateline ("Autumn 1888. London."), 32 clips in all. The files are in `public/audio/voice/<case-id>/` and carry the Gemini 3.8 Flash TTS, Riko credit.

`HookScreen` plays a hook clip with its line, and the dateline's clip with the dateline when there is one more clip than lines. `use-scroll-player.ts` lets narration lead Play the story through the visible title and paragraph units; without a clip or with sound off, it uses reading-time fallback. Between narrated steps there is a short breath, `NARRATION.breath` (0.5 s), and the scroll to the next step runs inside it. Read at my own pace does not start narration unless the reader starts playback or uses a listen control. One narration clip plays at a time and ducks the music.

`npm run voice:generate <case>` imports hand recordings when present or generates missing clips, then updates `src/lib/voice-library.ts`. Do not commit the source WAVs or the API key.

## Quality bar

- No sudden loud moment except the stamp and the legend-trust jump sting.
- Fade file edges and gain changes. Do not let repeated sounds machine-gun.
- Keep CPU bounded with the voice cap, throttles, and only active loops.
- Under reduced motion, sound remains available after the reader’s action. Do not start narration or music merely because the page loaded.

## Testing

Sound tests use the fake AudioContext in `src/test/fake-audio.ts`. `src/__tests__/sound-switch.test.tsx` renders the landing, story, desk, legends, verdict, and report and checks that the switch silences every audio element and effect there and that music returns when it is on again. On the desk and the verdict it checks that no music plays while the desk's room tone does, and that leaving for the legends or the report resumes the same track at the same position. `src/__tests__/music-start.test.tsx` starts a fresh app each time and checks that no music plays under the hook in either mode, that it starts when the hook ends or is skipped (or on the fallback timer), and that a refresh mid-story starts it with the first gesture. Run the suite after changing samples, mappings, levels, loops, narration, or playlist behavior.
