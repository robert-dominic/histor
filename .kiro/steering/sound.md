---
inclusion: always
---

# Sound: Histor

> Steering doc for Kiro. Read this before any task that touches sound. The code is `src/lib/sound/`.

## The rule

**Every sound is a real file, but the pen** (sound-files brief; the fix list brought the generated pen scratch back). The effects are recordings from Mixkit, chosen by the owner, imported by `npm run sfx:import` into `public/audio/sfx/`, and credited in the case credits ("Sound": Mixkit needs no attribution; it is credited as good practice). A narration clip, when a case has one, is a file too. **The music is off** (`MUSIC_ENABLED = false`). Quieter is better: the aim is atmosphere and weight, never a cartoon. **One thing is in focus at a time** (see "The mix").

## The sound plan (story rework)

- **The entry gate.** The play modal is the first thing on entering a case from anywhere else. Its click is the first gesture: it unlocks the sound, and then the hook plays with sound. There is no separate "Click anywhere for sound" hint in the story. On a reload there is no modal and no hook: the sound waits for the reader's first click or key.
- **The hook and the question screen sound the same:** the `question` loop plays underneath (from the hook screen's first line, and from the question screen's), and `question-pulse` plays as each line appears (`hook-line`, `question-line`). The generated sea and wind (`hook-ambience.ts`) and the four dread stingers (`dread-1` to `dread-4`, the `hook` events, `HOOK_SOUNDS`, `StorySection.hookSound`) are gone.
- **Chapters:** the pen's scratch while a chapter title is written (`pen`, throttled to `SOUND.penTicksPerSecond`). The story's text itself appears silently, and so does the picture's crossfade.
- **The file reader** opens and closes with the `click` (`reader`), both ways, like a modal; each sheet turned (Next or Back) is a soft paper sound (`page-turn`: `file-pickup`, quieter, its pitch a little up going on and down going back). Its Next and Back buttons and its own links are `data-ui-sound="off"`, so there is no second click.
- **No chapter cards:** a chapter's heading is written with the pen as it scrolls into view (`pen`, throttled as always).
- **Modals** (the play modal, the closing modal, the ? guide, the popovers) open with the `click`, and their text types in with `typewriter-key` (throttled to `SOUND.typeKeysPerSecond`). Closing is silent. The `modal` whoosh file is removed everywhere.
- **The header's sound button mutes everything:** the effects, the narrator and the story's music.
- Kept as before: the stamp, the file sounds, the eye, the murmur, the creak, the heartbeat, the rank's ding, the jump sting.

## The engine (`src/lib/sound/engine.ts`)

- **One `AudioContext`**, created lazily on the first user gesture (a pointer, a click, a touch or a key, anywhere), never before. A browser without Web Audio simply has no sound. Once it starts, the sound files load (`samples.ts`, about 1.4 MB, decoded once).
- **The hook screen has sound once the sound is unlocked** (see "Less noise"); before the first gesture it is silent, and it has no hint of its own; a click anywhere, Skip included, or choosing in the play modal unlocks the sound. **After a reload** (a saved choice, so no modal), while the sound is on but locked, the header's speaker gently pulses with a small "Click anywhere for sound" beside it (`CaseHeader`, `useSoundWaiting`: under the speaker below `lg`, left of the years on a laptop; on a phone the result's icon bar steps down under it); the first click or key anywhere unlocks it, and the pulse and the hint stop. "Play the story" never waits for the sound: it plays without it, and the click that unlocks the sound does not pause it (`unlockedSoundWith`, two fixes 2); the next one does. Not while the play modal is up, not with the sound off, not under reduced motion (where a gesture alone starts nothing).
- **Where the player is, said early, is not lost.** The case page says `place: story` in its own effect, which runs before the app's `startSound` (children's effects run first); the last `place` is kept (`lastPlaceEvent`) and picked up when the sound starts listening.
- **One control, Sound** (sound-files brief, 3): one icon in the case header (`SoundControls`, a speaker) for the effects and the narrator's voice, on or off (`histor:effects`; absent means on), with its volume (`histor:effects-volume`) in a popover. The play modal has one small switch, "Sound". There is no Music control while the music is off.
- **The popover rules (review-fixes brief, 2):** a click on the icon only turns the sound on or off; it never opens the popover. With a mouse, hovering opens it; moving into it keeps it; leaving both closes it after a 200ms grace. Only one popover is open at a time. Focus opens it; Escape or Tab away closes it. On touch, a long press opens it and a tap elsewhere closes it (`src/lib/use-popover.ts`, also used by the result screen's Share menu). Every popover is the one paper `Popover`.
- **Buses:** master, then a gate per channel; under the effects gate, the effects bus, and under it one gain per tier of the mix (`mix.ts`). The music side (its gate and duck) is kept for when music comes back.
- **The tab hidden:** everything fades out, and back in when it returns; the context then rests.
- **Components never call sounds.** They emit their moments (`src/lib/story-events.ts`); the engine listens, and the table in `src/lib/sound/sound-map.ts` says which file each moment plays. To change a sound, change its row there, or its file.
- **Every level and timing to tune is in `src/lib/sound/levels.ts`:** `SAMPLES` (each file's level, tier and whether it varies), `MIX` (the focus dip, the loops' levels and fades), `SOUND` (master, voices cap, throttles).

## The files (`npm run sfx:import`)

1. The owner keeps the WAVs (from Mixkit) in `~/histor-media/sfx/`, outside the repo (`HISTOR_MEDIA` overrides the folder).
2. `npm run sfx:import` converts each with `ffmpeg` (`src/lib/sfx-import.ts`, tested): MP3 at 96 kbps, mono for a short effect and stereo for a loop; the leading silence trimmed; loudness matched (`loudnorm`, about −18 LUFS); tiny fades so nothing clicks. A sound heard per letter keeps only its first key (`typewriter-key`); a loop is capped at 24s. It prints each file's size before and after.

**The one generated sound: the pen** (the fix list). The pen and pen-legend files are gone; every stroke of writing (headings, pages, the crew list and its un-writing, the signature, file titles, the legend's own pen a little lower, "You almost believed this.") is the old generated scratch, a faint tick of high-passed noise with a little random pitch and level (`src/lib/sound/scratch.ts`, `SCRATCH`), through the writing tier.

| File | Used for | Tier |
| --- | --- | --- |
| `click` | Every button and toggle, and every modal, popover and guide opening | ui |
| `typewriter-key` | Every typed letter (the modals' words, kickers, notes); throttled | writing |
| `question-pulse` | Each line of the hook screen and of the question screen | question |
| `typewriter-ding` | The rank appearing, and nothing else (the fix list: the end of a long typed line, `type-return`, is quiet) | writing |
| `stamp` | **Every** stamp: Record, Disputed, Legend (the files' and the legend intro's), UNSOLVED, Close the case, Chosen, the report's standing. `stampHit` (motion.ts) sends `stamp-hit` as it presses in. | stamp |
| `question` | Held under the hook screen and the question screen (a loop) | question |
| `room-tone` | The desk's atmosphere (a loop) | loop |
| `file-pickup` | Picking up a file (`folder-lift`); a sheet of the reader turning (`page-turn`, quieter) | file |
| `file-open` | A file opening (`flip` open; closing, the same, quieter) | file |
| `pin` | Pinning to a theory or "None of them" | file |
| `file-drop` | A file dropped on the floor (`folder-land`) | file |
| `heartbeat` | Hovering a final choice at the verdict (a loop; dread pass) | loop |
| `murmur` | Ghost text on the desk (a loop; dread pass) | loop |
| `eye` | The eye appearing (dread pass) | dread |
| `creak` | Too quiet for too long on the desk (dread pass) | dread |
| `jump-sting` | "You trusted a legend." (dread pass) | dread |

**Repeated sounds never machine-gun:** the pen at most 18 a second (`SOUND.penTicksPerSecond`, raised with the pen's 1.5× pace so its sound keeps up), the typewriter at most 14 (`SOUND.typeKeysPerSecond`); they, the click and the file actions vary their pitch (±4%) and level (±12%) a little each time (`SAMPLES_VARY`). **Typed text gets the typewriter; written text gets the pen** (`src/lib/typewriter.ts`, `src/lib/quill-writing.ts`).

## Cut (sound-files brief, 3)

Hover sounds (a file on the floor), the cursor-movement rush, the hook-fading whoosh, the thread drawing, the sea and wind ambience, the ship's bell, the hook's drone, the legend's whisper, and every generated recipe (`voices.ts`, `ambience.ts`, `score.ts` are gone). Their events stay silent. `CaseTheme.ambience` (the old layers and the bell's cue) is still in the case data and types, unused.

## The mix: one thing in focus (`mix.ts`, sound-files brief, 4)

- **The priority order** (`TIERS`): voice > stamp > dread (and the jump sting) > question > file actions > pen and typewriter > UI clicks > loops. Every file plays through its tier's gain. While a sound plays, every tier below it dips to `MIX.focusDuck` (0.4) and comes back as it ends; the voice holds the dip for as long as it speaks.
- **`room-tone`** (the clock) plays very low on the desk, and only there: not on the verdict or the report (their own place, `verdict`). Its 16s loop is seamless: each pass starts as the last begins to fade, crossfading over `MIX.roomTone.crossfade` (2s), so there is no seam. While **`murmur`** rises (ghost text on screen: the `ghosts` event, a little louder with each line), the room tone drops further, so only one of them is ever in focus. The murmur swells only while ghost text is on screen.
- **`question`** fades in under the question (from its first line) and out as the fork modal opens; back if the fork closes on the question; out when the reader goes back into the story.
- **`heartbeat`** fades in and out over about 0.5s (the `heartbeat` event).
- The loops live in `loops.ts`; they follow the moments even before the sound starts, and begin once the files are in.
- **`/dev/sound`** (development builds only) lists every file with its level, its tier and what it is for, with a button that plays it.

## The dread layer, kept under control (dread pass, 7 and 8)

All files, nothing generated. Quiet beats loud, rare beats constant.

- **The verdict:** a slow `heartbeat` while a final choice (a theory note) is hovered, fading in and out over 0.5s and quickening slowly the longer the hover (to 1.3× over 12s: `MIX.heartbeat`).
- **Ghost text:** the `murmur` grows a little with each ghost line on the desk and fades when they are gone (`ghosts`); the room tone drops under it.
- **The eye:** `eye`, a barely audible wet blink and a low breath, as it opens.
- **Too quiet for too long:** after 25s without input on the desk, a distant `creak` (`quiet`), at most once every 90s (`MIX.quietMs`, `MIX.creakEveryMs`).
- **The one jump scare:** `jump-sting`, the loudest file in the app and still capped (`SAMPLES['jump-sting'].level`), with everything else ducked.
- **Cut:** the cursor-movement rush and the whisper on touching a file (sound-files brief).
- **The mixer stops sounds piling up:** every file has a category (`ui`, `paper`, `dread`, `ambience`, `music`: `SAMPLES[name].category`). **Only one `dread` sound plays at a time, at least 6s apart** (`MIX.dreadGapMs`; the jump sting excepted: it is the moment). `ui` and `paper` sounds have per-sound cooldowns (`cooldownMs`; the pen and the typewriter are throttled by the table). The voices stay capped (`SOUND.maxVoices`), and the tiers keep the priority order (voice > stamp > dread > paper > ui).
- **Music on the desk** (when it comes back) at about half its story level (`MUSIC.level.desk`).

## Music: the landing playlist and one story playlist per case (`landing-music.ts`, `story-music.ts`)

The case-music engine (`music.ts`, `MUSIC_ENABLED = false`) is kept and unused. What plays is quiet playlists, each loaded from its own folder: the landing's, and one story playlist per case:

| Playlist | Folder | Where it plays |
| --- | --- | --- |
| landing | `public/audio/music/landing/` | The landing page, once the header's music button is pressed |
| story | `public/audio/music/story/<case-id>/` | That case's story, fading in after the hook, then for the rest of the case page (`storyPlaylist(caseId)`) |

- **Order:** on every page load a playlist starts at a random track, then plays the rest in order and loops (`pickInOrder`). Tracks crossfade.
- **Level:** about 15% (`LANDING_MUSIC_VOLUME`, `STORY_MUSIC_VOLUME` = 0.15). No volume control.
- **An empty or missing folder plays nothing, without errors**: a case with no story folder has no music.
- **`npm run music:import`** converts `~/histor-media/music/landing/` and every `~/histor-media/music/story/<case-id>/` (`HISTOR_MEDIA` overrides) to 128 kbps MP3 into those folders, and writes the tracks and their credits (from a `credits.txt` in each source folder, so each case has its own: `file | credit` or `file | title | credit`) to `src/lib/music-library.ts`, which `/credits` lists.
- The header's sound button (the effects channel) mutes the story's music with everything else; after a reload the first click or key lets the browser start it.

## Narration (`narration.ts`): the voice leads the story

- **The clips** come from `npm run voice:generate <case> [--force] [--no-api]`: a WAV already in `~/histor-media/voice/<case-id>/steps/` (hand-recorded, named `hook-N`, `title-N`, `chN-K`, `question`) is used as it is, and only a missing one is generated (`scripts/voice-generate.mjs`): one Gemini TTS call (`gemini-3.8-flash-tts`, voice Riko, the style as director's notes) per hook line, per step of each chapter in `docs/content/<case>-story.md`, per chapter title and for the question. WAVs go to `~/histor-media/voice/<case-id>/steps/` (never committed), mono 64 kbps MP3s to `public/audio/voice/<case-id>/` (`hook-N`, `chN-K`, `title-N`, `question`), and the list to `src/lib/voice-library.ts`. The key is read from `~/.config/histor/gemini-key` and never printed. Existing clips are skipped unless `--force`; it waits between calls and stops on a limit or billing error (the free tier allows 10 requests a day). The credit is "Narration generated with Gemini 3.8 Flash TTS in Google AI Studio (voice: Riko)." A chapter without a full set of clips has no voice; `voice-sync.test.ts` holds the library to the story.
- **"Play the story" is led by the voice** (`use-scroll-player.ts`): for each unit in order (a chapter's title, then each step) the page scrolls to it, the clip plays (the title's while the pen writes it), and when it ends, plus `NARRATION.beat`, the next comes. Without a clip, or with the sound off, a step stays for about its reading time. While the voice leads, the next chapter's title and text stay hidden (not only unread) until the current chapter's last clip has finished; then its title appears and its title clip plays, and the chapter continues. Pausing shows whatever is held. "Read at my own pace" is unchanged. The question screen plays `question.mp3` and the closing modal waits for it. Pausing silences the voice; playing again starts the current step again. The music ducks under the voice (`duck('voice')`).
- **"Read at my own pace" has no narration** unless the reader presses the play control, which then plays the voiced story from where they are. The header's sound toggle mutes the voice with the effects.
- Optional `narration?: { src, credit }` on `StorySection`, and `Case.centralQuestionNarration` for the question; validated (both non-empty strings). The Mary Celeste has no recordings yet, and everything works without them.
- **"Play the story":** a chapter's clip plays as its page is written, and Play waits for the clip to end, plus a short beat (`NARRATION.beat`), before moving on. The question's clip starts with its first line; its last line waits for the clip.
- **"Read at my pace":** a clip plays only when the reader presses the small **"Listen"** button, with the recording's credit beside it. Pressing it again stops it.
- One clip at a time. The voice is first in the mix: every sound file dips while it speaks. With the sound off, there is no voice.

## Master volume

The header's slider (`histor:effects-volume`, remembered) is the master for everything: the effects (their gate), the narration (`NARRATION.volume` times it) and the streamed music, landing, story and results (`SoundEngine.musicScale()`: the slider relative to `SOUND.defaultVolume`, times the duck, so the music sits under the voice at about 12%). Each layer keeps its own balance; `LandingMusic.refresh()` follows slider and voice changes. The on/off toggle is unchanged. `master-volume.test.ts` holds it.

## The one listener

`startSound` hears every click on a button, a link, a switch or a menu item and sends `ui-click` or `ui-toggle`: no component asks for it. An element marked `data-ui-sound="off"` (or inside one) has its own sound already and gets no click. Disabled controls are silent.

## Quality bar

- Nothing loud or sudden except the stamps and the one jump sting: the stamp is the loudest file but the sting, and every other sits at 75% of the stamp's level or less (a test holds it). The master is modest.
- No clicks: every file starts and ends with a tiny fade; gains always glide, never jump.
- CPU: no more one-shot voices at once than `SOUND.maxVoices` (another is skipped); the pen and the typewriter are throttled; a loop is one buffer source; the context rests once the tab is hidden and faded.
- Under reduced motion, sound still works (it is separate from motion), but nothing starts by itself: only the player's own choice (the header's toggle, or the play modal's switch), and narration never plays without "Listen".

## Testing

Tests run on a fake `AudioContext` (`src/test/fake-audio.ts`, with `loadFakeSamples` for stand-in buffers): the files the import writes match the table, every moment's file, the throttles and variation, the dread pool, the tiers and the focus dip, the loops, the voices cap, and no sound before a gesture.
