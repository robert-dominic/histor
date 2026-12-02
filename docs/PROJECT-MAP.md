# Project map

A guide to Histor's code for anyone opening this repo for the first time. Technical words are explained where they first appear.

## What Histor is, in one paragraph

Histor is an archive of real historical mysteries. Each case is told in five parts: a short hook, the real story (what the records say, in chapters), the legends volume (full retellings, bound like old newspapers, each with the record's correction at its end), the case files (a desk where you open evidence and pin it to theories), and the verdict (you choose a theory and see where historians stand). Every piece of evidence is tagged Record, Disputed or Legend, so the reader learns to tell history from myth. The whole app is static: there is no server and no account, and progress is saved in the browser.

## Run it

```
npm install
npm run dev      # the site on your computer
npm test         # every automatic check
npm run build    # the finished site, in dist/
```

## The top-level folders

- **`src/`**: the app itself. Every page, every piece of the screen, every rule.
- **`public/`**: files the browser loads as they are: the logo and icons, the certificate's paper, the ghost's two pictures, the sound effects, the music and the narration.
- **`docs/content/`**: the case text, written as plain documents first (see "How a case is built").
- **`scripts/`**: helper programs run by hand with `npm run` (see "The scripts").
- **`api/`**: one small serverless function that draws the preview picture for a shared result link.
- **`.kiro/`**: how the app was built with Kiro (see the last part).
- Loose files: `README.md`, `KIRO_LOG.md` (the build diary), `package.json`, `vercel.json` (hosting) and `LICENSE`.

## Where each part of the app lives

| Part | Where |
| --- | --- |
| The landing page (the gallery of cases) | `src/features/landing/`, opened by `src/pages/Home.tsx` |
| The hook and the story | `src/pages/Case.tsx`, `src/features/hook/`, `src/features/story/` |
| The legends volume | `src/features/legends/`, at `/case/<case>/legends` when the case has legends. A dark leather volume with faded brass: on a laptop it opens at the title page and contents, on a phone it starts closed on its cover ("Tap the cover to open."). `?legend=<id>` turns to that legend, riffling when it is more than two spreads away. The last page is the end page, with a stamp back to the case files; nothing turns past it. `LegendVolume` is the page; `FlipBook` turns the pages with StPageFlip (`page-flip`), and `flip-frame-loop.ts` stops the library's frame loop when a book goes away; `FadeBook` fades them under reduced motion; `volume-measure.ts` and `src/lib/legend-volume.ts` cut the pages to fit |
| The desk (files, theories, the reader) | `src/features/board/`, at `/case/<case>/files` |
| The verdict, certificate and report | `src/features/verdict/`, at `/case/<case>/verdict` and `/report` |
| A shared result | `src/pages/SharedResult.tsx` |
| Credits and Sources | `src/pages/Credits.tsx`, `src/pages/Sources.tsx` |
| The ghost (a grey picture of a ghost in a tattered sheet, `GhostSheet.tsx`, peeking in at the edges), ghost lines and the one jump scare (a grey face flashes in, then sheet ghosts drop on threads) | `src/features/dread/`; the two pictures in `public/ghost/`, described in `src/lib/ghost-images.ts` |
| Tappable names (portals) | `src/features/portals/` |
| Shared pieces (stamps, the case card, buttons) | `src/components/` |
| Rules and helpers (sound engine, motion, saving) | `src/lib/` |
| Colours, paper and ink effects | `src/styles/`, `src/index.css` |

## How a case is built

Every case lives in its own folder, `src/cases/<case>/`, and is listed once in `src/cases/index.ts`. Two are open: the Mary Celeste (`mary-celeste/`) and Jack the Ripper (`jack-the-ripper/`). The app's features never mention a case by name: they read everything from the case's data, and a test (`src/__tests__/archive-check.test.ts`) fails if a file under `src/features` or `src/pages` names one. **Adding a case means adding a folder and one line in the registry.**

1. **The story** is written first in `docs/content/<case>/story.md`, then entered in `src/cases/<case>/case.ts` with the people, places and terms the reader can tap.
2. **The case files** are written in `docs/content/<case>/files.md`. Each file has a tag (Record, Disputed or Legend), what it is, who said it and when, how solid it is, and which theories it could support. A test holds the code to this document word for word. A case can skip copying them: `src/lib/files-evidence.ts` builds the files and legends straight from the documents, with the case's `files-map.ts` saying each file's id and sources, which theory each name means (and which a file argues against), and which names open a portal. Jack the Ripper is built this way.
3. **The legends** are written in `docs/content/<case>/legends.md`. Each one has its title, italic “As told in…” source line, full retelling and a separate “The record:” correction. Cases that supply them copy them to `Case.legends`, with stable ids and sources; a sync test holds the copy to the document word for word.
4. **The theories** live in `case.ts`, each with a one-line claim and where historians stand. That standing stays hidden until the verdict.
5. **Images** are in the case's `assets/images/` (`node scripts/case-images.mjs <case>` makes them from the originals). The hook can have its own picture, a chapter can change its picture at one of its steps, and a document is shown whole. Every image is credited on `/credits`, and a test fails if one is missing or unused.
6. **The chart** follows the story. A case's `voyage` is either a sea chart with a route (the Mary Celeste) or an old street map (`style: 'streets'`, Jack the Ripper's Whitechapel): the same component, `src/features/story/VoyageChart.tsx`, draws both.
7. **Narration** (optional): voice clips in `public/audio/voice/<case>/`, one per hook line (and one more for the dateline, if recorded), chapter title, step and the question. A case without them still works. In "Play the story" a short breath of half a second (`NARRATION.breath`) separates the steps. No case has music of its own: the app's one playlist (`src/lib/sound/app-music.ts`) plays on every page.

## How sound works

All sound code is in `src/lib/sound/`. Browsers block sound until the visitor clicks, so it starts on the first click. Parts of the app never play sounds themselves: they announce what happened ("a stamp landed"), and one table, `sound-map.ts`, says which file plays. Every level is in `levels.ts`. The sound switch in the header mutes everything, and its slider is the master volume.

## The scripts

Run with `npm run <name>`.

- `dev`, `build`, `preview`, `test`, `lint`: the usual.
- `content:check`: checks every case-files document and supplied legends document for its required structure and source-line shape.
- `sfx:import`, `music:import`: turn the original recordings into small MP3s and write their credits.
- `voice:generate <case>`: turns narration recordings into clips (or generates missing ones with Gemini TTS).
- `node scripts/case-images.mjs <case>` (no npm alias): turns a case's original pictures into small WebP files, with sized copies for the story.
- `landing:images`, `landing:textures`, `costume:import`: prepare pictures and paper textures as small WebP files. `costume:import` also makes the ghost's two pictures, always in grey, in `public/ghost/`: the sheet ghost's head and shoulders for peeking (`sheet-peek`), the whole sheet for the jump-scare swarm (`sheet-full`), and the jump scare's face (`face-flash`).

The original recordings and pictures are kept outside the repo, so only the small, finished files are committed.

## How Kiro was used (`.kiro/`)

- **`steering/`**: the standing rules Kiro reads before every task: the product, design, motion, sound, folder structure and tech choices.
- **`specs/`**: the plans for the bigger pieces of work (requirements, design and a task list each), kept as a record of how they were built.
- **`hooks/`**: automations. When Kiro saves a file in `docs/content/`, one checks the case text; when it changes a case's data, another runs the tests.
- **`agents/`**: a read-only reviewer that fact-checks case content against the web and reports, without ever editing.