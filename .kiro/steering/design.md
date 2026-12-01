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

Define shared colours in the `@theme` block in `src/index.css`; components use the named tokens. The current palette is `ash`, `paper`, `ink`, `muted`, `rust`, `rust-night`, `record`, `ghost-day`, `ghost-ink`, `night`, `night-ink`, `ghost-night`, `brass`, `slate`, `chalk`, `chart-ink`, `chart-amber`, and `chart-green`.

Body text needs at least 4.5:1 contrast. Large display text needs at least 3:1. Put image text on paper or on a dark layer that preserves contrast.

## The logo

`public/brand/` contains cream and ink HISTOR wordmarks. `src/lib/brand.ts` provides the inline H mark used by `HistorMark` in the case header and preloader. The landing opening and landing header use the cream wordmark files. The favicons, touch icon, manifest icons, and default preview image carry the brand.

The certificate and PDF currently use text wordmarks: `HISTOR · CASE FILE` and `HISTOR · CASE REPORT`. The certificate model does not place a separate H mark.

## Day into night

The landing, hook, desk, verdict, and report use the night palette. In the story, `dayNightStep` updates the page background as the current chapter changes. Story images have per-chapter grading under a dark readable text layer. Grain and vignette stay decorative and must not reduce text contrast.

## The landing page

The landing is a night gallery in `src/features/landing`.

- `src/cases/index.ts` defines six exhibits. The Mary Celeste is the featured open case. Jack the Ripper, D. B. Cooper, the Princes in the Tower, the Dancing Plague, and Amelia Earhart are sealed exhibits with landing images.
- Frames use the landing textures, paper mounts, torn edges, tape, and a stable per-case variation. The active frame is the only frame that opens or raises a sealed plaque.
- The opening docks the cream wordmark into the header while a blurred detail of the first picture settles into its frame. The words arrive after the frame.
- The stage commits one case move per gesture, key press, or rail selection. The current case is reflected in the hash. Reduced motion presents the exhibits as a stack with fades.
- The header wordmark returns to the first exhibit. The landing music button plays `LANDING_PLAYLIST` from `src/landing/music.ts`, not a Mary Celeste story playlist. It starts only when pressed, plays at `LANDING_MUSIC_VOLUME`, and crossfades tracks.
- The footer is shared by the landing, credits, and sources pages. It contains the animated HISTOR wordmark, archive links, and about links.

## The entry gate and hook

Entering an open case shows `PlayChoice` before the hook. The reader chooses Play the story or Read at my own pace; the choice unlocks sound. The `HookScreen` then displays the case image, hook lines, dateline, narration clips when available, and Skip before dissolving into the story.

A reload of a live case skips the choice and hook and restores the saved story position from session storage. Leaving the case clears that live marker, so a later arrival is an entry again.

## The case card

`CaseCard` and `StampButton` provide the shared paper card used for the story choice, story closing card, and desk guide. It has a solid aged-paper sheet, a coffee stain, a stamped case number, typed text, and a stamp action. A press can finish its typing. The stamp button emits the stamp moment before continuing.

## The chart

`VoyageChart` draws a reusable voyage chart from `Case.voyage`. It uses aged paper, brown coastlines, a compass, a dotted route, Caveat labels, point kinds, a key, and an optional inset. The live story chart shows the route and ship as the reader reaches chapters; the larger chart includes labels and inset detail.

## The story

`ScrollStory` is one freely scrolling page on desktop and phone. It does not use Observer, scroll snapping, pinned sections, or one-gesture steps.

- Chapters flow together and are as long as their content needs. A chapter group fades and rises into view through ScrollTrigger. Its heading is written letter by letter; paragraph text appears silently.
- The image layer is fixed behind the page and crossfades to the active chapter. The desktop text column occupies the left side over a gradient; mobile text uses the full darkened image.
- The rail scrolls to a chapter or the question. The play control scrolls at `SCROLL_PACE.autoplayPxPerSecond` and pauses on reader input. Narration leads the same scrolling sequence when clips exist.
- The final question is a full-screen dark section. The closing card opens after the narrated path, or after the reader reaches and advances from the question in read mode.
- Reduced motion leaves the content available without writing or autoplay and uses short image fades.

## The reading room

`/case/:id/legends` is available only when a case supplies `Case.legends`. On desktop it is a night room under the desk lamp: a wooden newspaper rack, drawn in code, holds one straight-edged paper-old sheet for each legend. The masthead is always the invented “THE LEGEND”; real publications appear only in the italic “As told in…” line. A seeded tilt keeps each paper stable.

Opening a paper uses Flip and `paper.move` to bring it to a centred dialog, then one unfold. The reading paper is at most 60rem wide and 88% of the viewport high. Its ghost-ink story scrolls inside it; when the record reaches view, a rust “THE RECORD” stamp lands and its correction types onto a clipped slip. Escape, close, or the backdrop returns focus to the rack paper. Previous and Next swap papers without closing. Reduced motion uses fades and immediate stamp and slip states.

Below 768px there is no rack. Papers stack and overlap on the page; opening one fills the screen. The page has no face, ghost lines, or jump scare. Story music and the case sound control remain available.

## The desk

The investigation appears on desktop at 1024px and above. Smaller screens receive a gate with a Continue anyway path.

- The desk combines a theory board, a floor of case files, a set-aside tray, a guide, and a file reader. Files can be opened, pinned, set aside, or dragged.
- The reader is a folder with a fixed information page and measured content sheets. Sheets do not scroll; Next and Back lift or restore the visible sheet.
- File status stays hidden until opening. A sealed file pinned without opening remains sealed. A legend pinned to a theory can count as trusted at the verdict even if it was never opened.
- The theory board responds to the reader's pins. Threads connect theories and pinned-file cascades. The desk uses the costume textures for files, cork, and wood.
- The case header uses the real inline H mark beside the case title. The desk does not add a separate wax seal or decorative H.

## The verdict and certificate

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

## Interaction and assets

Portals work by delegation in the story and file reader. Hover opens a portal card on fine pointers, click pins it, and touch and keyboard controls remain available. Clickable elements use the pointer cursor on hover-capable devices.

Every shipped image, texture, sound, music track, and font has a credit on `/credits`. Story images show captions only when supplied; portal images expose their credit from an info control. Never AI-generate real people.

## Dread

Dread is rare, quiet, tied to evidence status, and disabled or reduced for reduced motion.

- Ghost lines can rise from desk files. Legend files may twitch and a legend stamp can dip the lamp.
- The current face is the whole carved `face.webp` texture: its stem, colour, mouth, eye-hole glow, and moving eyes are visible. It appears after 30 active seconds, then every 60–90 active seconds in the story or 30–60 on the desk. Phones double the gaps. It stays 3–5 seconds, avoids modals, loaders, autoplay, narration, and report pages, and never appears under reduced motion. It uses one of six looks, with a size, tilt, and mirror variation.
- A trusted legend can trigger the single jump scare after a verdict. It uses the face, the jump sting, and a tinted face swarm. Reduced motion removes the cut and sting.

## Avoid

- No book or page-flip interface, owls, wolves, séance, medium, or ancestor framing.
- No generic Halloween decoration: pumpkins, bats, or orange-and-purple.
- No gore. Dread comes from absence, not shock.

The current carved-pumpkin face conflicts with the pumpkin rule above. It is an existing implementation that will be replaced by a ghost.

## Credits

`/credits` lists the shipped images, textures, sound effects, music, narration, fonts, logo, and certificate paper. `src/lib/__tests__/credits-audit.test.ts` keeps the tracked asset lists aligned with those credits. Add a credit when adding an asset.
