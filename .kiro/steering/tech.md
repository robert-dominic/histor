---
inclusion: always
---

# Tech

## Stack

- **React 19 + strict TypeScript + Vite** for the browser app.
- **React Router** routes: `/`, `/case/:id`, `/case/:id/legends`, `/case/:id/files`, `/case/:id/files/:evidenceId`, `/case/:id/verdict`, `/case/:id/report`, `/credits`, `/sources`, `/result/:caseId`, and `/r/:caseId`. `/dev/sound` exists only in development. Other paths render the fallback page.
- **Vercel Edge Functions** in `api/og.ts` and `api/r.ts` render share metadata and certificate preview images. The browser app otherwise ships its case data and assets locally.
- **GSAP** and `@gsap/react` provide animation. The app uses ScrollTrigger, SplitText, Flip, Draggable, TextPlugin, ScrambleText and CustomEase where the implementation needs them.
- **Lenis** provides smooth page scrolling when motion is allowed.
- **Tailwind CSS v4** provides layout and responsive utilities. `src/index.css` and `src/styles/effects.css` hold tokens and signature effects.
- **Audio** uses the in-house Web Audio effects engine plus HTML audio elements for music and narration.
- **Deployment** is Vercel. Google Fonts load at runtime, and the Edge image route fetches those fonts when it renders a card.

## Rules

1. Keep case content and ordinary media local to the app. Do not add runtime content APIs.
2. Use React context and `useReducer` for investigation state. Do not add an external state library.
3. Wrap every localStorage access in `try`/`catch`. The investigation key is `histor:case:<caseId>` and the app must still work without storage.
4. Do not put animation values in React state. Animate DOM values with GSAP or CSS.
5. Prefer `transform` and `opacity`. The implemented exceptions are small text blur, SVG drawing attributes, stamps, and the effects listed in `src/lib/motion.ts`. Do not animate a large image blur.
6. Supply a reduced-motion path for each animation. Use `gsap.matchMedia()` or `prefers-reduced-motion`; retain fades where the code does.
7. Test responsive work at 375px and 1440px. Limit hover-only behavior to `@media (hover: hover) and (pointer: fine)`.
8. Keep controls keyboard reachable with visible focus treatment. Modals and popovers must handle Escape and focus correctly. Mark decoration as `aria-hidden`.
9. Ship images as WebP where possible. The shipped audio is MP3: effects in `public/audio/sfx/`, music in `public/audio/music/`, and narration in `public/audio/voice/`. Lazy-load below-the-fold media where the component supports it.
10. Audio begins only after the reader has made a gesture or chosen a story mode. Keep the case sound control visible.
11. Keep case data typed. A case that fails TypeScript or validation does not ship as open.

## Commands

- `npm run dev`: local dev server
- `npm test`: test suite
- `npm run build`: TypeScript build and production bundle
- `npm run preview`: preview the production bundle
- `npm run content:check`: validate editorial case-file structure
