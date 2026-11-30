# Histor

**Legend or history? You decide.**

Histor turns history's great unsolved mysteries into investigations you can play. Hear the story told plainly, open the case files, weigh what people have claimed for a century and a half, and file your own verdict. Every claim is labelled: **Record**, **Disputed** or **Legend**. Trust a legend, and the case will tell you.

**Play it:** [histor.space](https://histor.space)
**Built for:** Kiroween 2026 (Costume Contest)

---

## The problem

Most people meet history through short videos and retellings. They're gripping, and they quietly mix sworn records with things someone made up decades later. The Mary Celeste is a perfect example: the "warm meal still on the table" never appears in the sworn testimony, and even the famous name "Marie Celeste" comes from a short story by Arthur Conan Doyle.

Histor keeps the thrill of the mystery and gives the reader one new skill: **telling the record from the legend.**

## How it works

1. **The gallery.** Each case hangs on the wall as a piece of evidence. Scroll through them; open one.
2. **The story.** A narrated telling, in plain language, from the hook to the open questions. Every case follows the same seven beats: the hook, the people, the journey, the discovery, what doesn't add up, how the legend grew, and the hand-off to you.
3. **The desk.** Every claim ever made about the case, as a case file: what it is, who said it and when, how solid it is, and which theories it could support. Read them, then pin them to the theories you believe.
4. **The verdict.** Choose what you think happened. See where historians stand, how many legends you trusted, and whether you sided against the record.
5. **The certificate.** Sign it, download it, share it. A shared link opens your certificate for whoever you send it to.

## The costume

Kiroween asked for a costume, so everything in Histor wears one. Case files are aged paper with tape and coffee rings; the board is old cork; the map is a hand-inked sea chart; modals are stamped case cards; and a carved face peeks in now and then. Trust a legend and the faces come down on threads.

## Built with Kiro

Histor was planned, specified and built with Kiro, in the IDE and then the Kiro CLI.

- **Specs** (`.kiro/specs/`): requirements, design and task lists for each major piece of work.
- **Steering** (`.kiro/steering/`): the standing rules every task follows: the product and its story pattern, design, motion, sound, structure, tech choices, and how to treat historical facts.
- **Hooks** (`.kiro/hooks/`): saving case text in `docs/content/` runs a content check (the four sections, valid tags, known theories); changing case data runs the related tests.
- **A custom agent** (`.kiro/agents/histor-content-reviewer`): a read-only reviewer that fact-checks case content against the web.
- **Powers and MCP:** Context7 for library docs, Tavily for research.
- **Property-based tests** with fast-check, among about 1,300 tests.

The build is logged session by session in [`KIRO_LOG.md`](KIRO_LOG.md).

## Tech

React 19, TypeScript and Vite · GSAP (ScrollTrigger, Flip, Observer) and Lenis for motion · Tailwind v4 · Vitest and fast-check · Vercel (with `@vercel/og` for share previews). Narration was generated with Gemini text-to-speech.

## Project structure

A plain-language guide to every folder is in [`docs/PROJECT-MAP.md`](docs/PROJECT-MAP.md). In short:

| Folder | What's in it |
| --- | --- |
| `src/features/` | Each part of the app: landing, story, desk, verdict, dread |
| `src/cases/` | One folder per case: story, files, theories, images |
| `docs/content/` | The master text of each case, checked by a hook |
| `public/audio/` | Sound effects, music and narration |
| `.kiro/` | Specs, steering, hooks and agents |

## Adding a case

1. Write the story and the case files in `docs/content/<case>-story.md` and `<case>-files.md`, following the seven-beat pattern and the file format in the steering docs.
2. Create `src/cases/<case>/` with the case data and images, and register it in `src/cases/index.ts`.
3. Add its music to `histor-media/music/story/<case>/` and run `npm run music:import`.
4. Record the narration and run `npm run voice:import`.

## Run it locally

```bash
npm install
npm run dev
```

Other scripts: `npm test`, `npm run build`, `npm run content:check`. See the project map for the import scripts.

## Credits

Every image, texture, sound and music track is listed on the [credits page](https://histor.space/credits), with its creator and source. Sources for each case are on the [sources page](https://histor.space/sources).

## Team

Robert Dominic ([devzohar.vercel.app](https://devzohar.vercel.app)), with Eugene and Anthony.

## License

See [LICENSE](LICENSE).