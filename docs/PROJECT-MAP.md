# Project map

A plain-language guide to Histor for Robert. If a word is technical, it is explained where it first appears.

## The top-level folders

- **`src/`** is the app itself: every page, every piece of the screen, every rule of the game. Almost all the work happened here.
- **`public/`** holds files the browser fetches as they are: the logo, the website icons, the certificate's paper picture, and all the sound and music files.
- **`docs/`** holds writing about the project. `docs/content/` is the case text (see below). `docs/archive/briefs/` keeps the old instruction notes from earlier build rounds. `docs/notes.md` is loose working notes.
- **`scripts/`** holds small helper programs you run by hand (see "The npm scripts").
- **`api/`** holds one small server-side piece that draws the preview picture shown when a result link is shared (the "og" image).
- **`.kiro/`** is the record of how Kiro was used (see its own part below).
- **`dist/`** is the finished website that the build produces. It is rebuilt every time and is not saved in git.
- Loose files: `README.md` and `CLAUDE.md` (an introduction and a pointer to the rules), `KIRO_LOG.md` (a diary of the build), `package.json` (the list of tools and commands), `vercel.json` (hosting settings) and `LICENSE`.

## Where the pages live

All pages are in `src/pages/` and `src/features/`. A "feature" is a folder holding everything for one part of the app.

- **Landing page** (the gallery of frames): `src/features/landing/`, opened by `src/pages/Home.tsx`.
- **The story** (hook, then the scrolling chapters, the question and the closing card): `src/pages/Case.tsx`, with `src/features/hook/` and `src/features/story/`.
- **The desk** (floor of files, board of theories, the reader that opens a file): `src/features/board/`, reached at `/case/<case>/files`.
- **The results** (verdict, reveal, certificate, report): `src/features/verdict/`, at `/case/<case>/verdict` and `/case/<case>/report`. A shared link opens `src/pages/SharedResult.tsx`.
- **Credits and Sources**: `src/pages/Credits.tsx` and `src/pages/Sources.tsx`. The credits list is checked by a test, so every image, texture and sound must be listed.
- Other folders: `src/features/dread/` (the face, ghost lines and the one jump scare), `src/features/portals/` (the tappable names), `src/components/` (shared pieces such as buttons and the stamp), `src/lib/` (the rules and helpers, such as the sound engine), `src/styles/` (colours and the paper and ink effects).

## Where a case's content lives

Everything for one case sits in its own folder, `src/cases/<case>/` (today only `mary-celeste`).

- **Story text**: written first as plain text in `docs/content/mary-celeste-story.md`, then entered in `src/cases/mary-celeste/case.ts` together with the people, places and terms that can be tapped.
- **Case files (the evidence)**: `docs/content/mary-celeste-files.md` is the master text. `case.ts` holds them in code, and `files-map.ts` ties each file's "could support" names to the theories. A test checks that the code matches the text word for word.
- **Theories**: in `case.ts`, each with a name, a one-line claim and where historians stand.
- **Music**: the story playlist's files are in `public/audio/music/story/<case>/`, and its credits are in `src/lib/music-library.ts`. The landing page has its own folder, `public/audio/music/landing/`.
- **Images**: in `src/cases/<case>/assets/images/`. The frames of the other, sealed cases use pictures from `src/landing/images/`.

Adding a case means adding a folder and one line in `src/cases/index.ts`.

## How sound and music work

All sound code is in `src/lib/sound/`. Browsers refuse to play sound until the visitor clicks something, so the sound starts on the first click or key press. Parts of the app do not play sounds themselves. They announce what happened ("a stamp landed") and a table in `sound-map.ts` says which file plays. Every sound effect is a real recording, except the pen scratch, which is generated. The Sound switch (in the header and on the play card) turns all of it on or off and is remembered. Music is separate from effects. The landing page has a playlist, started by its round music button. Each case has a story playlist that starts after the hook, at a low level, with tracks fading into each other. The results page plays the same story playlist even more quietly. The levels are all in `src/lib/sound/levels.ts` and the music levels in `src/lib/story-music.ts` and `src/lib/landing-music.ts`.

## The npm scripts

Run these from the project folder with `npm run <name>`.

- `dev`: starts the site on your computer for trying it out.
- `build`: checks the code for mistakes, then makes the finished website in `dist/`.
- `preview`: shows the finished website from `dist/`.
- `test`: runs all automatic checks. `test:watch` reruns them as files change.
- `lint`: checks the code for style problems.
- `content:check`: checks the case text files in `docs/content/` for missing parts.
- `sfx:import`: turns the sound-effect recordings in `~/histor-media/sfx/` into small files in `public/audio/sfx/`.
- `music:import`: does the same for music, and writes the credits list.
- `landing:images` and `landing:textures`: prepare the landing page's pictures and paper textures.
- `costume:import`: prepares the desk's textures (old folders, cork, wood, the face).

The original recordings and pictures are kept outside the project, in `~/histor-media/`, and are never saved in git.

## What is in `.kiro/` and why

This folder is the record of how Kiro was used, so it stays as it is.

- **`steering/`**: the standing rules Kiro reads before any task: what the product is, design, motion, sound, structure, technical choices and how to treat historical facts.
- **`specs/`**: the written plans (requirements, design, task lists) for the bigger pieces of work.
- **`hooks/`**: small automations that run when something happens. One checks the case text whenever `docs/content/` is saved, and another runs the tests when case data changes.
- **`agents/`**: a helper agent that fact-checks case content against the web.
