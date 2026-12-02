---
inclusion: fileMatch
fileMatchPattern: "src/**/*.{tsx,ts,css}"
---

# Motion

`src/lib/motion.ts` is the motion source of truth. Use its named tokens for GSAP ease and duration values. Add a token there before reusing a new motion pattern.

## 1. Decide whether it should animate

Every animation needs a purpose: feedback, an explained state change, or a scene transition. Rare moments may be cinematic. Repeated interactions should be short. Do not animate merely to fill space.

## 2. The motion tokens

Use a token with `tween('token-name')` instead of copying an ease or duration into a component. `motion-audit.test.ts` checks GSAP calls outside `motion.ts` for literal ease and duration values.

| Token | Use |
| --- | --- |
| `ink.in`, `ink.out` | Text and ink entering or leaving |
| `paper.lift`, `paper.move`, `paper.land` | Reader sheets and paper movement |
| `stamp.hit`, `stamp.press`, `stamp.release`, `stamp.shake`, `stamp.spread` | Stamp feedback and status moments |
| `hover`, `layout`, `scene` | Small feedback, layout transitions, and scenes |
| `book.cover`, `book.turn`, `book.riffle` | The legends volume: a phone's cover turning open, one page turn, and one quick turn of a riffle across more than two spreads (StPageFlip takes the time) |
| `scroll.group`, `scroll.picture`, `scroll.chart`, `scroll.question` | The scrolling story |
| `dread.rise`, `dread.lid`, `dread.blink`, `dread.flicker`, `dread.twitch`, `dread.cut` | Dread moments |
| `swarm.drop`, `swarm.rise`, `swarm.sway` | The jump-scare swarm |
| `landing.*` | Landing opening, stage, hover, text, rewind, and music |

`STEP` defines the shared fast, base, slow, and scene delay scales. `QUICK_OUT` is the short exit for menus and slips. Use linear easing only for constant movement where the code needs it.

The story is a free-scrolling page. `ScrollStory` uses ScrollTrigger for chapter activation, group entrances, image crossfades, the chart, and the central question. It has no GSAP Observer, no forced steps, no snap, and no pinned story sections. Its current timings are in `SCROLL_PACE` in `src/lib/story-pages.ts`; the legacy `STORY_PACE` remains a utility export but does not drive the scrolling story.

## 2b. Repeated moments

A file opening, stamp landing, card opening, and landing move should play each time the user reaches that interaction. The story’s group entrances are ScrollTrigger one-time reveals as they first enter view; ordinary backward scrolling does not replay a step sequence because no step sequence exists.

## 3. State changes

Use short exits and clear entrances. Use Flip with `layout` when the implementation changes layout. Do not move unrelated files when one file is pinned, dropped, or opened. Reduced motion keeps fades and removes travel, sway, and other unnecessary movement.

## 4. Performance rules

- Prefer `transform` and `opacity`.
- The current exceptions are small text blur, SVG drawing attributes, stamp `clip-path`, and small quill effects. Never animate a full-screen image blur.
- Move hover glows and shadows on separate opacity layers. Do not animate `box-shadow` or a large `filter` on hover.
- Set `will-change` only while animation needs it.
- Keep story image sources appropriately sized and use their `srcSet` where available.

## 5. Rules

1. Enter from a small, readable change such as opacity and `scale(0.95)`, never from `scale(0)`.
2. Keep modals and full-screen file views centred. Portal cards originate from their trigger.
3. Pressable controls use the existing short press treatment.
4. Stagger only where it helps the reader follow a group. Do not block interaction for a stagger.
5. Limit reveal blur to 2px except for the small landing text blur already in the code.
6. Use GSAP or transitions for interruptible UI. Reserve keyframes for constant decorative movement.
7. Use tabular figures for changing numbers.

## 6. GSAP and smooth scrolling

- Set up and clean up component animation with `useGSAP` when it owns GSAP work.
- Use `gsap.matchMedia()` or `prefers-reduced-motion` for full and reduced paths.
- Do not store tween progress in React state.
- `SmoothScroll` creates one Lenis instance when reduced motion is off and the browser supports it. It is driven by GSAP’s ticker and updates ScrollTrigger. Components pause Lenis while they need controlled scrolling or a modal holds the page.
- Native inner scrollers use `data-lenis-prevent`.

## 6b. Dread motion

The ghost (`GhostSheet`, the grey picture of a ghost in a tattered sheet) is activity-based. `EYE.firstAfter` is 30 seconds. Later appearances occur every 60–90 active seconds in the story and 30–60 on the desk, doubled on phones. In the legends room, `LEGENDS_EYE.firstAfter` is 45 seconds of activity there, then the story's 60–90, doubled on phones, peeking only from the left or right edge beside the book (`legendsPlacement()` in `src/lib/eye-watch.ts`). Each stays 3–5 seconds. It slides and fades in with `dread.lid`; the points of light over its eye holes move with `face.follow` and `face.drift`, only ever within the holes. In the jump scare the grey face flashes in at the sting with `dread.blink` (from `scale(0.96)`), holds for `dread.lid`, and goes with `dread.blink`; the swarm of full-length sheet ghosts drops as it goes (`swarm.drop`, then `swarm.sway`, and `swarm.rise` at the end). Everything on the ghost and the face that moves is a transform or opacity, and the looks are a still tint layer over the picture, never a CSS filter. It uses timers rather than an idle frame loop, and it is absent under reduced motion.

Ghost lines, legend twitching, the shadow, and the jump scare stay rare. The jump scare is the one deliberate sharp moment and only follows a verdict that trusted a legend. Its reduced-motion path does not cut to black, play the sting or flash the face.

## 7. Check before shipping

Slow a changed animation down and inspect its transform origin, opacity, easing, interruption behavior, and phone layout. Run the motion tests after changing tokens or GSAP calls.
