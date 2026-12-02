---
inclusion: always
---

# Design

## Typography: three voices

The legend is dramatic, the record is old print, and the app talks like a case clerk with a typewriter. Fonts load from Google Fonts. Do not commit font files.

| Role | Font | Use |
| --- | --- | --- |
| Display | Grenze Gotisch | Case titles, headings and major moments. Never body copy. |
| Record | Old Standard TT | Story, testimony, evidence, and long reading. |
| App voice | Special Elite | Stamps, labels, buttons, prompts and small UI text. |

Caveat is the handwritten face for voyage-chart labels.

## Colour: the Ash palette

Define shared colours in the `@theme` block in `src/index.css`; components use the named tokens. The current palette is `ash`, `paper`, `ink`, `muted`, `rust`, `rust-night`, `record`, `ghost-day`, `ghost-ink`, `night`, `night-ink`, `ghost-night`, `brass`, `leather`, `leather-brass`, `volume-paper`, `volume-ink`, `volume-ghost`, `volume-rust`, `slate`, `chalk`, `chart-ink`, `chart-amber`, and `chart-green`.

Body text needs at least 4.5:1 contrast. Large display text needs at least 3:1. Put image text on paper or on a dark layer that preserves contrast.

## The logo

`public/brand/` contains cream and ink HISTOR wordmarks. `src/lib/brand.ts` provides the inline H mark used by `HistorMark` in the case header and preloader. The landing opening and landing header use the cream wordmark files. The favicons, touch icon, manifest icons, and default preview image carry the brand.

The certificate and PDF currently use text wordmarks: `HISTOR · CASE FILE` and `HISTOR · CASE REPORT`. The certificate model does not place a separate H mark.

## Day into night

The landing, hook, desk, verdict, and report use the night palette. In the story, `dayNightStep` updates the page background as the current chapter changes. Story images have per-chapter grading under a dark readable text layer. Grain and vignette stay decorative and must not reduce text contrast.

## The landing page

The landing is a night gallery in `src/features/landing`.

- `src/cases/index.ts` defines six exhibits. Two are open: the Mary Celeste, the featured case, whose frame shows one of its chapter images, and Jack the Ripper, whose frame keeps its own landing picture (the Punch cartoon "The Nemesis of Neglect"; an open case with no `frameChapter` keeps its `image`). D. B. Cooper, the Princes in the Tower, the Dancing Plague, and Amelia Earhart are sealed exhibits with landing images.
- `/case/<id>` for a sealed case is its own page in the 404's style (`src/pages/SealedCase.tsx`): the same dark page, grain and header; a case card with the case's real title and years under a red, slightly turned SEALED stamp; "This case hasn't been opened yet. Its files are still being gathered."; a BACK TO THE ARCHIVE stamp button; and the ghost peeking in once (`GhostPeekOnce`, shared with the 404).
- Frames use the landing textures, paper mounts, torn edges, tape, and a stable per-case variation. The active frame is the only frame that opens or raises a sealed plaque.
- The opening docks the cream wordmark into the header while a blurred detail of the first picture settles into its frame. The words arrive after the frame.
- The stage commits one case move per gesture, key press, or rail selection. The current case is reflected in the hash. Reduced motion presents the exhibits as a stack with fades.
- The header wordmark returns to the first exhibit. The landing music button is the landing's face of the one Sound switch. Pressed while silent, it turns sound on and starts the app playlist (`APP_PLAYLIST` in `src/lib/sound/app-music.ts`, shuffled, at `MUSIC_VOLUME`). Pressed while music plays, it turns all sound off. The landing is a music page: the first gesture anywhere on it (a frame included) starts the playlist, and music already playing carries on. The plain header on `/credits` and `/sources` has the same button.
- The footer is shared by the landing, credits, and sources pages. It contains the animated HISTOR wordmark, archive links, and about links.

## The entry gate and hook

Entering an open case shows `PlayChoice` before the hook. The reader chooses Play the story or Read at my own pace; the choice unlocks sound. The `HookScreen` then displays the case image (the hook's own `image`, or the first chapter's), hook lines, dateline, narration clips when available (one per line, and one for the dateline when it was recorded, as for Jack the Ripper), and Skip before dissolving into the story.

A reload of a live case skips the choice and hook and restores the saved story position from session storage. Leaving the case clears that live marker, so a later arrival is an entry again.

## The case card

`CaseCard` and `StampButton` provide the shared paper card used for the story choice, story closing card, and desk guide. It has a solid aged-paper sheet, a coffee stain, a stamped case number, typed text, and a stamp action. A press can finish its typing. The stamp button emits the stamp moment before continuing. The desk guide is the exception: its text, "How to investigate" and four plain sentences, the same for every case, is simply there when it opens, never typed.

## The chart

`VoyageChart` draws a reusable chart from `Case.voyage`, in one of two styles. The sea chart (the Mary Celeste) uses aged paper, brown coastlines, a compass, a dotted route, Caveat labels, point kinds, a key, and an optional inset; the live story chart shows the route and ship as the reader reaches chapters, and the larger chart includes labels and inset detail. The street map (`style: 'streets'`, Jack the Ripper's Whitechapel, traced on the 1894 Ordnance Survey map) uses the same paper, brown ink, compass, key and Caveat hand: hatched blocks, streets as double ink lines named along their length, and its places marked one by one as the story reaches them (a rust dot, or an ink cross for a trace), each label with a smaller note (a name and a date). It has no route and no ship.

## The story

`ScrollStory` is one freely scrolling page on desktop and phone. It does not use Observer, scroll snapping, pinned sections, or one-gesture steps.

- Chapters flow together and are as long as their content needs. A chapter group fades and rises into view through ScrollTrigger. Its heading is written letter by letter; paragraph text appears silently.
- The image layer is fixed behind the page and crossfades to the active chapter. The desktop text column occupies the left side over a gradient; mobile text uses the full darkened image.
- The rail scrolls to a chapter or the question. The play control scrolls at `SCROLL_PACE.autoplayPxPerSecond` and pauses on reader input. Narration leads the same scrolling sequence when clips exist.
- The final question is a full-screen dark section. The closing card opens after the narrated path, or after the reader reaches and advances from the question in read mode.
- Reduced motion leaves the content available without writing or autoplay and uses short image fades.

## The legends volume

`/case/:id/legends` is available only when a case supplies `Case.legends`. Libraries bind old newspapers into big leather volumes; the legends of a case are one such bound volume, lying open on the desk. Nothing on this page is tilted: the book, its pages and every line of text sit straight, and no text scrolls inside a page.

- **The room.** The desk's dark wood under the night wash (`DeskSurface`), one warm lamp pool centred behind the book, and the grain over everything. No other objects.
- **The volume.** Centred and always fully on screen: as large as fits within 92% of the width (at most 1200px) and 84% of the height, two pages side by side, each about 0.7 as wide as it is tall (`volumeSize` in `src/lib/legend-volume.ts`). A dark, worn `leather` edge (near black-brown, #2b1f19, a little darker at its edges) shows a few pixels around the pages, with small corners in faded brass (`leather-brass`, #8a7448), a soft shadow in the gutter and a soft shadow under the book.
- **The pages.** Paper-old newsprint under the desk lamp: `volume-paper` (#c9ba98), warmer and dimmer than `paper`, with a lamp falloff toward the edges and a faint darkening toward the gutter, all with straight edges. Text is in the softer `volume-ink` (#2e261d), the legends in `volume-ghost` (#313a3e, because `ghost-ink` falls to 3.4:1 on this paper) and the stamps in `volume-rust` (#6e2116). Measured over every pixel of the text area as drawn, the legend text reads at 5.1:1 or more. Every page has its number at the foot and the case title as an Old Standard TT italic running head. Page 1 is the title page: “The Legends of” the case, e.g. “The Legends of the Mary Celeste” or “The Legends of Jack the Ripper” (Grenze Gotisch), “Bound for the Histor archive” in italic, and the app's note in Special Elite. Page 2 is the contents: each legend's title with a dotted leader to its page number and its “As told in…” line; each line turns to its legend. Contents that run on to the next page carry a small italic “Contents, continued” heading there.
- **A legend.** It starts on a new page: the invented masthead “The Legend” (Grenze Gotisch) between two thin rules, the “As told in…” line in italic, the title as an Old Standard TT headline, then the text with a drop cap, in the volume's ghost ink at 18px on desktop and 17px on a phone, line height 1.6. Real publications appear only in the “As told in…” line.
- **Pagination.** As in the file reader, an invisible copy at the real page size lays the text out (`volume-measure.ts`) and breaks it at paragraph, then sentence, then word boundaries. It never cuts a word, overflows or scrolls, and it measures again on a resize and when the fonts arrive, keeping the reader's place.
- **The record.** After the legend's last paragraph, on its last page or the next, a straight rust “THE RECORD” stamp lands with the stamp sound and the correction is typed in Special Elite on a clipped slip of plain paper. It plays the first time that page is in view; a press on the slip finishes the typing; a return shows it at once.
- **Turning.** StPageFlip (`page-flip`, MIT) turns real HTML pages with a curl and a moving shadow; the book never moves. A page corner lifts slightly under a hovering pointer, the hint that pages turn; the cover never moves on hover. Drag or click a corner, click the outer half of a page, use the arrow keys, or the control bar under the book (Previous page, Contents, Next page and the page count). Each turn plays a quiet `file-pickup` through `volume-turn`. A jump of more than two spreads (a contents line, Contents or a deep link) riffles: three or four quick turns in a row (`book.riffle`, about 120ms each) under one paper sound, landing on the page; a shorter jump is a single turn. When the library is destroyed, its frame loop is stopped (`flip-frame-loop.ts`).
- **Opening.** On a laptop the book is already open at the title page and contents: no closed cover and no opening. `?legend=<id>` opens there too, then turns (or riffles) to that legend after a breath.
- **The end page.** The last page, after the last legend, in the app's voice: “Here the legends end.”, then “The record is in the case files.”, and a straight stamp button, BACK TO THE CASE FILES, to `/case/:id/files`. Nothing turns past it: no blank page and no back cover, Next page is disabled there and Previous page works. When it falls alone on the left of the last spread, the right side shows the back board's plain paper lining, which does not turn.
- **Phone (under 768px).** One page at a time, as wide as the screen less a clear 16px margin at each side, under the header and above the control bar, and as tall as fits. The book starts closed on its leather cover with the title in faded brass, and one quiet line under it in Special Elite, “Tap the cover to open.”, which goes once it is open. A tap on the cover turns it open (`book.cover`, about 1s). Swipe to turn; the same control bar and pages, the title page and contents first, the end page last.
- **Reduced motion.** No curl, no riffle and no cover, on a phone too: the open book shows a spread (or a page) and a turn or a jump is a short fade (`FadeBook`); the stamp and the slip simply appear.

The ghost may peek in rarely from the room's left or right edge, never over the book (see Dread). The page has no ghost lines or jump scare. The app's music carries on here, and the case Sound switch silences everything, page turns included.

## The desk

The investigation appears on desktop at 1024px and above. Smaller screens receive a gate with a Continue anyway path.

- The desk combines a theory board, a floor of case files, a set-aside tray, a guide, and a file reader. Files can be opened, pinned, set aside, or dragged.
- The open file never shows "Could support" (the theories a file points to): the reader thinks for themselves. The data stays, for the verdict and the report.
- The reader is a folder with a fixed information page and measured content sheets. Sheets do not scroll; Next and Back lift or restore the visible sheet.
- File status stays hidden until opening. A sealed file pinned without opening remains sealed. A legend pinned to a theory can count as trusted at the verdict even if it was never opened.
- The theory board responds to the reader's pins. Threads connect theories and pinned-file cascades. The desk uses the costume textures for files, cork, and wood.
- The case header uses the real inline H mark beside the case title. The desk does not add a separate wax seal or decorative H.

## The verdict and certificate

Every card on the verdict and report pages sits straight: the theory notes, the rank card, the certificate preview and the report. Only the small rubber stamps keep their slight tilt.

The report page reveals the leading historical theories, compares the reader's verdict, and shows a rank card. The certificate model in `src/lib/certificate.ts` is shared by the on-screen canvas, saved PNG, and `/api/og` image.

The certificate says: “This certifies that”, the investigator name or “an unnamed investigator”, “investigated {case} and filed a verdict.”, “The case remains unsolved.”, and, when available, “Investigation ended {date}”. It does not say that the reader closed or solved the case. Its number is derived from the name and investigation date. The PDF follows the same unresolved wording.

The result screen lets the reader sign, save, share, or copy the certificate link. Shared copy says the reader investigated the case and that it is still unsolved.

## Evidence status: the visual language

| Status | Look | Meaning |
| --- | --- | --- |
| Record | Crisp record-blue ink and clean paper | Contemporary record |
| Disputed | Crooked, smudged stamp | A claim under argument |
| Legend | Ghost ink and a faded paper treatment | Later invention or addition |
| Unexamined | Plain folder with status hidden | Not yet assessed |

## Music and the one switch

The app has one playlist for the music pages: the landing, the story, the legends volume, the report, and the plain pages. It is shuffled, and it carries on across page changes without restarting. The desk and the verdict are quiet: the music fades out and pauses there, and the same track fades back in on the next music page. No case has its own music. The report plays the same playlist at its calmer level. The header Sound switch (the music button on the landing header) is the only control, and it silences music, effects, narration, and page turns everywhere. See `sound.md`.

## Interaction and assets

Portals work by delegation in the story and file reader. Hover opens a portal card on fine pointers, click pins it, and touch and keyboard controls remain available. Clickable elements use the pointer cursor on hover-capable devices.

Every shipped image, texture, sound, music track, and font has a credit on `/credits`. Story images show captions only when supplied; portal images expose their credit from an info control. Never AI-generate real people.

## Dread

Dread is rare, quiet, tied to evidence status, and disabled or reduced for reduced motion.

- Ghost lines can rise from desk files. Legend files may twitch and a legend stamp can dip the lamp.
- The ghost is a real picture: a ghost in an old, tattered sheet with two dark eye holes (by Wolfgang Eckert, Pixabay), shown by `GhostSheet` (`src/features/dread/GhostSheet.tsx`). It is only ever shown in grey, never in its own colours: `npm run costume:import` greys it into two WebP files in `public/ghost/`, so its brown stains read as old dirt, never as blood, and its white stays an aged grey, never pure white. `sheet-peek` is its head and shoulders, fading away below, for peeking in at the edges; `sheet-full` is the whole sheet, ragged hem and all, for the jump-scare swarm. Over each eye hole lies a tiny, faint, pale point of light that follows the cursor on fine pointers, drifts on touch, and stays still under reduced motion. The points move only within the holes, whose centres and shapes were measured on the picture itself (`GHOST_SHEET.holes` in `src/lib/ghost-images.ts`).
- The ghost appears after 30 active seconds, then every 60–90 active seconds in the story or 30–60 on the desk, peeking from a random screen edge. Phones double the gaps. It stays 3–5 seconds, avoids modals, loaders, autoplay, narration, and report pages, and never appears under reduced motion. It uses one of six looks from `src/lib/face-looks.ts`, applied to the grey picture: grey and ghostly, translucent, three faint cold tints (a sickly green, a frost and a cold blue, multiplied over the sheet as a still layer, never a warm tint and never strong colour), and clear. A size, tilt, and mirror vary too. The 404 page and a sealed case's page each have one peek.
- In the legends room the ghost is rarer: first after about 45 active seconds there, then every 60–90 (doubled on phones). It peeks only from the room's left or right edge, beside the book and never over its pages, and where the book leaves no room (most phones) it does not appear. Its sound is the eye's breath, quieter. The legends room has no ghost lines and no jump scare.
- A trusted legend can trigger the single jump scare after a verdict. At the jump sting, a ghostly face (by Pete Linforth, Pixabay; `public/ghost/face-flash.webp`) flashes in, close and filling the middle of the screen, for as long as the scare's `dread.lid`. Its blue mist is greyed to a cold grey and its edges fade into the black; it appears nowhere else in the app. Then a swarm of full-length sheet ghosts in the faint cold tints drops on threads, and the pen writes the line. Reduced motion removes the cut, the sting and the face.

## Avoid

- No storybook or page-flip interface anywhere, with one exception: the legends' bound volume (a bound newspaper volume, not a storybook).
- No owls, wolves, séance, medium, or ancestor framing.
- No generic Halloween decoration: pumpkins, bats, or orange-and-purple.
- No gore. Dread comes from absence, not shock.

## Credits

`/credits` lists the shipped images, textures, sound effects, music, narration, fonts, logo, the ghost's two pictures, and certificate paper. `src/lib/__tests__/credits-audit.test.ts` keeps the tracked asset lists aligned with those credits. Add a credit when adding an asset.
