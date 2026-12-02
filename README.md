<p align="center">
  <img src="docs/readme/landing.png" alt="Histor: the gallery of cases" width="100%">
</p>

<h1 align="center">Histor</h1>

<p align="center"><strong>Legend or history? You decide.</strong></p>

<p align="center">
  <a href="https://histor.space"><strong>Play it at histor.space</strong></a> ·
  Built with Kiro for Kiroween 2026 ·
  <a href="LICENSE">MIT</a>
</p>

---

Histor is an archive of history's great unsolved mysteries, turned into investigations you can play. For each case, hear the story told plainly, open the case files, weigh what people have claimed over the years, and file your own verdict. Every claim is labelled **Record**, **Disputed** or **Legend**. Trust a legend, and the case will tell you.

The archive opens with **the Mary Celeste**, the ship found sailing with no one aboard in 1872, and **Jack the Ripper**, the five women killed in Whitechapel in 1888 and the killer who was never named. D. B. Cooper, the Princes in the Tower, the Dancing Plague and Amelia Earhart are already on the wall, sealed until their files are ready.

## The problem

Most people meet history through short videos and retellings. They're gripping, and they quietly mix what was recorded at the time with details someone added decades later. Nobody tells the viewer which is which.

Take the first case in the archive. In the Mary Celeste story, the famous "warm meal still on the table" never appears in the sworn testimony, and even the name "Marie Celeste" comes from a short story. Every mystery has layers like these.

Histor keeps the thrill of the mystery and teaches one skill that works on any of them: **telling the record from the legend.**

---

## The journey through a case

Every case follows the same journey. The screenshots show the first one, the Mary Celeste.

### 1. The gallery
The archive hangs on the wall as pieces of evidence, one per case. Scroll through them, one at a time, and open a case.

<img src="docs/readme/landing.png" alt="The gallery of cases" width="100%">

### 2. The hook
A dark screen, a few facts, and the question that started it all.

<img src="docs/readme/hook.png" alt="The hook screen" width="100%">

### 3. The story
A narrated telling in plain language, with the text following the narrator. Every case is told in the same seven beats: the hook, the people, the journey, the discovery, what doesn't add up, how the legend grew, and the hand-off to you.

<img src="docs/readme/story.png" alt="A narrated chapter with the moving highlight" width="100%">

### 4. The desk
Every claim ever made about the case, as a case file on the floor. Open one to read what it is, who said it and when, how solid it is, and which theories it could support. Then pin it to the theory you believe.

<p>
  <img src="docs/readme/desk.png" alt="The desk: theories on the board, case files on the floor" width="49%">
  <img src="docs/readme/file.png" alt="An open case file" width="49%">
</p>

### 5. The verdict
Choose what you think happened. No one has proven what happened in these cases, so Histor never tells you you're wrong: it shows where most historians lean, and how many legends you trusted along the way. Trust a legend, and the ghosts come down on threads.

<p>
  <img src="docs/readme/legend.png" alt="You trusted a legend" width="49%">
  <img src="docs/readme/certificate.png" alt="The signed certificate" width="49%">
</p>

### 6. Share it
Sign your certificate and share the link. Whoever opens it sees your verdict, and a button to investigate the case themselves.

<img src="docs/readme/shared.png" alt="A shared certificate" width="100%">

### On a phone
<p>
  <img src="docs/readme/mobile-1.png" alt="Histor on a phone: the gallery" width="32%">
  <img src="docs/readme/mobile-2.png" alt="Histor on a phone: the story" width="32%">
  <img src="docs/readme/mobile-3.png" alt="Histor on a phone: a case file" width="32%">
</p>

---

## The costume

Kiroween asked for a costume, so every part of Histor wears one. The case files are aged paper with tape and coffee rings. The board is old cork. The map is a hand-inked sea chart for the Mary Celeste, and an old street map of Whitechapel, in the same brown ink, for Jack the Ripper. Every modal is a stamped case card, and every main button is a rubber stamp. An old, tattered sheet of a ghost, always in grey, peeks in from the edges now and then, with points of light in its eyes that follow you.

---

## Built with Kiro

Histor was planned, specified and built with Kiro, first in the IDE and then in the Kiro CLI. For a few days, while waiting for new Kiro credits, I continued with Claude Code, then moved back to Kiro as soon as they arrived. I directed the build as a product engineer: every feature went through a spec or a prompt, and every change through tests.

Kiro's credits ran out while opening the second case; I finished it with Claude Code.

| Kiro feature | How Histor uses it |
| --- | --- |
| **Specs** (`.kiro/specs/`) | Requirements, design and task lists for each major piece of work |
| **Steering** (`.kiro/steering/`) | The standing rules for every task: the product and its story pattern, design, motion, sound, structure, tech, and how to treat historical facts |
| **Hooks** (`.kiro/hooks/`) | Saving case text runs a content check (sections, tags, theories); changing case data runs the related tests |
| **Custom agent** (`.kiro/agents/`) | A read-only reviewer that fact-checks case content against the web |
| **Powers and MCP** | Context7 for library docs, Tavily for research |
| **Kiro CLI** | Most of the final week's work, one fresh session per task |
| **Property-based tests** | fast-check, among about 1,300 tests |

The build is logged session by session in [`KIRO_LOG.md`](KIRO_LOG.md).

## Tech

React 19 · TypeScript · Vite · GSAP (ScrollTrigger, Flip, Observer) · Lenis · Tailwind v4 · Vitest and fast-check · Vercel, with `@vercel/og` for share previews · Narration by Gemini text-to-speech

## Project structure

A plain-language guide to every folder is in [`docs/PROJECT-MAP.md`](docs/PROJECT-MAP.md). In short:

| Folder | What's in it |
| --- | --- |
| `src/features/` | Each part of the app: landing, story, desk, verdict, dread |
| `src/cases/` | One folder per case: story, files, theories, images. Adding a case doesn't touch the rest of the app |
| `docs/content/` | The master text of each case, checked by a hook |
| `public/audio/` | Sound effects, music and narration |
| `.kiro/` | Specs, steering, hooks and agents |

## Adding a case

1. Write the story, case files, and legends in `docs/content/<case>/story.md`, `files.md`, and `legends.md`, following the seven-beat pattern and the file format in the steering docs.
2. Create `src/cases/<case>/` with its data and images, and register it in `src/cases/index.ts`. The case files and legends can be built straight from the documents (`src/lib/files-evidence.ts`, as Jack the Ripper's are), and the pictures imported with `node scripts/case-images.mjs <case>`.
3. Record the narration and run `npm run voice:generate <case>`. The case needs no music of its own: the app's one playlist plays on every page.

## Run it locally

```bash
npm install
npm run dev
```

Also: `npm test`, `npm run build`, `npm run content:check`. The import scripts are described in the project map.

## Credits

Every image, texture, sound and music track is listed on the [credits page](https://histor.space/credits) with its creator and source. The historical sources for each case are on the [sources page](https://histor.space/sources).

## Author

Made by **Robert Dominic** · [devzohar.vercel.app](https://devzohar.vercel.app)

## License

[MIT](LICENSE) © 2026 Robert Dominic