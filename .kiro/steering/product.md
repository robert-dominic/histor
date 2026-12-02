---
inclusion: always
---

# Product: Histor

> Steering doc for Kiro. Read this before any task.

## Name

**Histor** comes from ancient Greek ἵστωρ: the one who investigates, witnesses, and judges. The user is the histor. Pronounce it HISS-tor. Always write it with a capital H.

## One-liner

An interactive archive of real historical mysteries. Readers hear the mystery, learn the record, open case files, and reach their own verdict.

## The problem

Famous mysteries arrive as blended myths. Testimony, guesses, and later fiction often become one story. Histor separates them so a reader can judge the evidence.

## Who it is for

Histor is for curious people who like mysteries and dark history but may know nothing about a case. Explain names, technical terms, and context where they first matter.

## The experience

Each open case follows one flow. The landing shows the wider archive.

### 1. Home: the landing page

The home page is a night gallery of six historical mysteries. Two cases are open: the Mary Celeste, first, and Jack the Ripper, second, which keeps its own picture in its frame (the Punch cartoon "The Nemesis of Neglect"). D. B. Cooper, the Princes in the Tower, the Dancing Plague, and Amelia Earhart follow, sealed.

The landing opening docks the Histor wordmark while the first frame settles. A wheel gesture, swipe, key, or rail choice commits one exhibit move. The active frame opens an available case; a sealed frame raises its plaque. The hash follows the active case, and the page continues to the footer after the final exhibit.

The app's one playlist starts with the reader's first gesture on a music page: a click, tap or key on the landing (a frame included), or the hook's end (or Skip) on a direct arrival at the story. The hook itself has no music under it: it has its own sounds. The music then carries on through the story, the legends volume, the report, `/credits` and `/sources`. The desk and the verdict are quiet thinking pages: the music pauses there and resumes on the next music page. The button is the same master Sound switch as the case header's, so pressing it while music plays turns all sound off.

### 2. The hook

An entry to an open case starts with a choice card: Play the story or Read at my own pace. The choice unlocks sound, then the hook shows the case image, its short lines, and dateline before dissolving into the story. No music plays under the hook; it starts as the story begins. Skip is always available.

A reload of the same live case skips the card and hook and restores its saved story position. Leaving the case makes the next arrival a new entry.

### 3. The real story

The story is one normal scrolling page on every screen size. `ScrollStory` does not use Observer, step navigation, snap, or pinned chapters.

- Chapters flow into one another. A chapter heading writes as it comes into view; groups of text fade and rise. The reader can scroll freely in either direction.
- The fixed image layer crossfades by chapter and the surrounding page tone changes with the chapter.
- The rail scrolls to a chapter or the final question. The play control scrolls at a reading pace and stops when the reader scrolls, touches, or uses a scrolling key.
- Both open cases have narration files for the hook, five chapter titles, every story paragraph, and the question; the Ripper's hook also reads its dateline. When the reader chooses Play the story, narration leads the same scrolling sequence, with a short breath (about half a second) between narrated steps. Read at my own pace remains silent until the reader chooses playback.
- A chapter may change its picture at one of its steps, and a document (a letter, a memo, a small map) is shown whole rather than cropped.
- References in story text open portal cards. A pointer hover can preview a card, click pins it, and touch and keyboard users can open it.
- The final question leads to the case-files card. In read mode it waits for the reader to reach and advance from the question.

Editorial source text lives in `docs/content/<case>/story.md`, `files.md`, and `legends.md`. The runtime story, case files, and optional full legends live in the case data, and sync tests keep all supplied editorial documents aligned.

Writing rules:

- Use plain sentences and explain technical terms at first use.
- Mark uncertainty. Do not turn a theory or legend into a fact.
- End a chapter with a fact, question, or tension that invites the reader onward.
- Follow `content-integrity.md` for every historical claim.

### 4. The legends volume

A case with full legend data offers `/case/:id/legends` from the closing card and the report. Each open case has seven full retellings, bound like old newspapers in one leather volume that lies open on the desk ("The Legends of the Mary Celeste", "The Legends of Jack the Ripper"). Nothing on the page is tilted, and no text scrolls inside a page.

- On a laptop the volume is already open at the title page (“The Legends of” the case, “Bound for the Histor archive”, and the app's note that none of it is the record) and the contents, with no closed cover and no opening. On a phone it starts closed on its dark leather cover with the title in faded brass and “Tap the cover to open.”; a tap turns the cover open. Under reduced motion there is no cover. `?legend=<id>` opens at the title page and contents, then turns to that legend.
- The contents lists each legend with its page number and its “As told in…” line; a line turns to that legend.
- Each legend starts on a new page under the invented masthead “The Legend”; a real newspaper, magazine, book, film, or oral source appears only in its italic “As told in…” line. The text reads in ghost ink and flows on over as many pages as it needs, cut by measuring at the real page size.
- After the last paragraph, a rust “THE RECORD” stamp lands and the record's correction is typed onto a clipped slip, the first time that page is in view.
- Pages turn with a real page curl (drag or click a corner, click the outer half of a page, swipe, the arrow keys, or the control bar with Previous page, Contents, Next page and the page count). Phones show one page at a time; reduced motion swaps pages with a short fade.
- Rarely, the ghost peeks in from the room's left or right edge, never over the book's pages, with one quiet breath of a sound. The room has no ghost lines and no jump scare.

A case with no `legends` field offers no legends links and its legends URL returns to the case.

### 5. The board

The investigation has theories and evidence files.

- Theories state a name and one-line claim. Their historical standing remains hidden until the verdict.
- Evidence begins sealed. Opening a file reveals Record, Disputed, or Legend through its stamp and source-backed text.
- The reader can pin an opened file to a theory or None of them. On desktop, a file can also be dragged there without opening; it stays sealed until opened.
- A pinned sealed legend can count as a trusted legend at the verdict. A file pinned to None of them does not count as support.
- The board responds to the reader’s own pins. It does not reveal the historians’ answer early.
- The desk is designed for large screens. Under 1024px, the reader sees a gate and may continue to the phone layout.

The case card is shared by the entry choice, closing card, and desk guide. The chart is generated from the case’s `voyage` data and follows the story: an old sea chart with the route for the Mary Celeste, an old street map of Whitechapel for Jack the Ripper, its places marked one by one as the story reaches them.

### 6. The verdict

After the case’s `closeThreshold` number of files are opened, Close the case unlocks. The reader chooses a theory. The report reveals where historians lean, compares that with the reader’s choice, shows a playful rank, and generates a shareable certificate.

The certificate records that the named reader, or an unnamed investigator, investigated the case and filed a verdict. It says that the case remains unsolved and records when the investigation ended. It never says the case was solved or closed.

The report mirrors the reader’s reasoning. It includes their verdict, evidence they used, relevant unopened evidence, legends they trusted, and the historians’ position. It is not a grade.

## Core model

- **Case:** metadata, story sections, hook, theories, evidence, optional full legends, sources, references, voyage, and theme.
- **Legend:** a stable id, an “As told in…” source line, the full retelling, its record correction, and source ids.
- **Theory:** a stable id, claim, and historical standing.
- **Evidence:** a stable id, source ids, historian reading, and one status: Record, Disputed, or Legend.
- **Reference:** a person, place, term, or ship that can open a portal.
- **Source:** a titled primary or secondary source with a link or citation.

The editorial file format is parsed by `src/lib/files-doc.ts` (and the legends by `legends-doc.ts`). `npm run content:check` checks every case's Record, Disputed, and Legend sections, file shape, theory names, and legends. The Mary Celeste has 26 files: 14 Record, 6 Disputed, and 6 Legend. Jack the Ripper has 26 files: 13 Record, 8 Disputed, and 5 Legend; its case files and legends are built from its documents by `src/lib/files-evidence.ts`.

## Tracking the investigation

The investigation is stored locally per case. It records opened evidence ids, pins, and the verdict. Local storage is optional: the app still runs when it is unavailable. Reopening a case clears that investigation.

## UX principles

1. The app speaks plainly and reacts to the reader’s actions.
2. It has discovery and consequences, but no score, lives, timer, or penalty.
3. Reveal status by opening evidence. Do not show it on sealed files.
4. Make motion skippable and respect reduced motion.
5. Treat phones as a working reading experience and large screens as the full desk experience.
6. Let evidence status carry the atmosphere: record is solid, disputed is argued, and legend is ghostly.

## Voice

The voice is dry, a little mischievous, and never flippant about the people in a case. It can be sharp about invented legends.

- “Well... that part never happened.”
- “Most people stop here.”
- “You trusted a legend. Happens to the best of us.”

## Atmosphere

The shared system uses type, paper, files, stamps, portals, and the report. Each open case provides its own typed content, images, references, voyage data, and optional material settings. Music is the app's one playlist; no case has its own. The dread has one figure: a ghost in an old, tattered sheet, a real picture shown only in grey, with points of light in its two eye holes that watch the reader. It peeks in rarely on the story, the desk and the legends room, and it leads the one jump scare, which opens with a ghostly grey face flashing in at the sting. Modern effects and narration are credited as modern work; they are never presented as period recordings.

Avoid storybook and page-flip interfaces anywhere, with one exception: the legends' bound volume (a bound newspaper volume, not a storybook). Also avoid owls, wolves, séance, medium, ancestor framing, gore, and generic Halloween decoration.

## V1 scope

- Landing archive with six cases in a fixed order.
- Two open cases, built from the same components: the Mary Celeste and Jack the Ripper, each with hook, scrolling story, seven-legend bound volume, portals, case files, desk, verdict, report, certificate, music, and narration. No feature or page names a case (a test holds it).
- Local investigation persistence, sound controls, responsive reading, and the desktop-first desk.

## Stretch

- A chart transition from a selected landing case to its story.
- Open the next archived case, D. B. Cooper, when its content, assets, sources, and validation are complete.

## Not in V1

User accounts, a backend for investigation data, AI chat, and social features beyond browser and platform sharing links.

## Content rules

All historical content follows `content-integrity.md`. No claim ships without a status and a source.
