---
inclusion: always
---

# Structure

## Folders

```
src/
  App.tsx             router and top-level providers
  main.tsx            application bootstrap
  app/                investigation provider, route layout, phone gate and smooth scrolling
  cases/              case registry, case data and case-specific files
    mary-celeste/     the first open case, its data, file mapping and images
    jack-the-ripper/  the second open case: its data, its files-map.ts (ids, sources, theory and portal names) and images
  components/         shared controls, cards, header, footer and marks
  costume/textures/   desk textures
  features/
    board/            desk, files, reader, pins, theories, threads and dragging
    dread/            preloader, the ghost (GhostSheet, the grey sheet picture), ghost lines, legend twitch and the jump scare with its face
    fork/             closing card at the story question
    hook/             case hook screen
    landing/          gallery landing page, frames, opening and music button
    legends/          the legends' bound volume: page cutting, page turns and the record slip
    portals/          inline reference triggers and cards
    story/            free-scrolling story, player, chart, rail and play choice
    verdict/          verdict, reveal, certificate and sharing controls
  landing/
    images/           sealed-case landing pictures
    textures/         landing frame textures
  lib/                domain logic, persistence, motion, content parsing and utilities
    sound/            all audio: Web Audio effects engine, loops, narration, the one app playlist and its player
  pages/              Home, Case, Credits, Sources, shared result, dev sound and fallback pages
  styles/             signature CSS effects
  test/               shared test helpers
  types/              case and voice contracts
  __tests__/          top-level application tests
  index.css           Tailwind theme tokens and global styles
```

The Vercel share endpoints are outside `src/` in `api/og.ts` and `api/r.ts`. Editorial source files live in `docs/content/<case-id>/` as `story.md`, `files.md`, and `legends.md`; tests keep every open case's hook, story, files, and legends in sync with its case data, word for word. A case's files and legends may be built from its documents by `src/lib/files-evidence.ts`, with its ids, sources, theory names and portal names in the case's `files-map.ts` (as Jack the Ripper's are). Case pictures are imported from `~/histor-media/cases/<case-id>/images/` by `scripts/case-images.mjs`; the originals stay outside the repo.

## Rules

1. Put runtime data and assets for an open case in `src/cases/<case-id>/`. Add its registry entry in `src/cases/index.ts`; add or update its matching editorial files in `docs/content/<case-id>/` when the case uses them.
2. Features read case content from `Case` data. Do not add case-specific copy to reusable feature components.
3. Case data is TypeScript, not JSON, and must satisfy `src/types/case.ts`.
4. References in story text use `{{ref:<id>|<label>}}`. The renderer turns them into portal triggers, and every id must exist in the case references.
5. Keep ids short, stable and kebab-cased. Evidence ids start with `e-`; theory ids start with `t-`.
6. Put one React component in each PascalCase component file. Keep feature-only components in their feature folder.
7. Use the `@/` alias for imports from `src/`.
