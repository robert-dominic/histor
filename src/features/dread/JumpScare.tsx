// src/features/dread/JumpScare.tsx
// The one jump scare (dread pass, 8). After the case is closed, if the player relied on a legend: the screen cuts to
// black for a beat; at the sting (the loudest moment in the app, and still capped: `SAMPLES['jump-sting']`) a ghostly
// face in cold grey (the scare's own picture, SCARE_FACE: by Pete Linforth, Pixabay) flashes in, close, filling the
// middle of the screen, and holds there as long as the scare's lid takes (`dread.lid`); then it goes, and a swarm of
// sheet ghosts (GhostSheet, full length) drops on threads; the pen writes under them, "You trusted a legend."; then it
// clears and the reveal goes on as before (`onDone`). The face shows nowhere else in the app. Under reduced motion there
// is no cut, no sting and no face: the swarm simply hangs there and the line simply appears, and goes. It covers
// everything while it plays; the line is announced to screen readers.
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import GhostSheet from '@/features/dread/GhostSheet';
import Quill from '@/components/Quill';
import { SWARM, swarmLayout, variantStyle, type SwarmItem } from '@/lib/face-looks';
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';
import { JUMP_SCARE } from '@/lib/jump-scare';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { createQuillWriter, splitForQuill } from '@/lib/quill-writing';
import { emitStoryEvent } from '@/lib/story-events';

gsap.registerPlugin(useGSAP);

/** The pen's letters a second, under the swarm. */
const PEN_RATE = 16;

/** Whether the scare plays in full (so the face flashes): motion allowed, in a browser that can say. */
const playsInFull = () => typeof window.matchMedia === 'function' && !window.matchMedia(MOTION_QUERIES.reduced).matches;

export default function JumpScare({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const swarm = useMemo(() => swarmLayout(), []);
  // Decided once, as the scare's timeline is: under reduced motion the face is never there at all.
  const [flash] = useState(playsInFull);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useGSAP(
    () => {
      const root = rootRef.current;
      if (root === null) {
        return;
      }
      const finish = () => doneRef.current();
      // Without matchMedia nothing is animated (as everywhere in the app): it is simply skipped.
      if (typeof window.matchMedia !== 'function') {
        finish();
        return;
      }
      const reduced = window.matchMedia(MOTION_QUERIES.reduced).matches;
      if (reduced) {
        // No cut, no sting and no face: the line simply appears, and goes. The swarm hangs still: no drop, no sway.
        emitStoryEvent({ type: 'eye' });
        gsap
          .timeline({ onComplete: finish })
          .fromTo(root, { opacity: 0 }, { opacity: 1, ...tween('ink.in') })
          .to(root, { opacity: 0, ...tween('ink.out') }, `+=${JUMP_SCARE.quietHold}`);
        return;
      }
      const face = root.querySelector<HTMLImageElement>('[data-scare="face"]');
      // Decoded ahead (it waits at opacity 0, which a browser may not draw), so it is there on the flash's first frame.
      void face?.decode?.().catch(() => undefined);
      const line = root.querySelector<HTMLElement>('[data-scare="line"]');
      const point = root.querySelector<HTMLElement>('[data-scare="quill"]');
      const body = root.querySelector<HTMLElement>('[data-scare="quill-body"]');
      const items = gsap.utils.toArray<HTMLElement>('[data-swarm="item"]', root);
      const sways: gsap.core.Tween[] = [];
      const away = (_index: number, element: HTMLElement) => -(element.offsetHeight + 40);
      gsap.set(items, { y: away });
      const split = line === null ? null : splitForQuill(line);
      const timeline = gsap.timeline({ onComplete: finish });
      // The cut to black.
      timeline.fromTo(root, { opacity: 0 }, { opacity: 1, ...tween('dread.cut') });
      // A beat; then the sting, and the face is there, all at once, close. It holds as long as the lid takes, then goes.
      const stingAt = tween('dread.cut').duration + JUMP_SCARE.beat;
      const blink = tween('dread.blink');
      const swarmAt = stingAt + blink.duration + tween('dread.lid').duration;
      timeline.call(() => emitStoryEvent({ type: 'jump-sting' }), undefined, stingAt);
      if (face !== null) {
        timeline.fromTo(face, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, ...blink }, stingAt);
        timeline.to(face, { opacity: 0, ...blink }, swarmAt);
      }
      // The swarm takes over: one eye sound for all, then the ghosts drop one after another and sway.
      timeline.call(() => emitStoryEvent({ type: 'eye' }), undefined, swarmAt);
      const drop = tween('swarm.drop');
      items.forEach((item, index) => {
        const sway = tween('swarm.sway');
        timeline.to(item, { y: 0, ...drop }, swarmAt + index * SWARM.stagger);
        timeline.call(
          () => {
            const amount = Number(item.dataset.sway ?? 3);
            gsap.set(item, { rotation: -amount });
            sways.push(gsap.to(item, { rotation: amount, duration: sway.duration * (0.85 + (index % 3) * 0.15), ease: sway.ease, yoyo: true, repeat: -1 }));
          },
          undefined,
          swarmAt + index * SWARM.stagger + drop.duration
        );
      });
      // The pen writes under them.
      let at = swarmAt + tween('dread.lid').duration / 2;
      if (split !== null && point !== null && body !== null) {
        const letters = split.chars as HTMLElement[];
        at += createQuillWriter(point, body).write(timeline, letters, at, PEN_RATE);
      }
      // It holds; then the swarm rises away, and the dark clears.
      timeline.call(() => sways.splice(0).forEach(sway => sway.kill()), undefined, at + JUMP_SCARE.hold);
      timeline.to(items, { y: away, ...tween('swarm.rise'), stagger: 0.05 }, at + JUMP_SCARE.hold);
      timeline.to(root, { opacity: 0, ...tween('scene') });
      return () => {
        sways.forEach(sway => sway.kill());
        timeline.kill();
        split?.revert();
      };
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} data-scare="" className="fixed inset-0 z-[85] grid place-items-center overflow-hidden bg-black opacity-0">
      {/* The face, close: a square as tall as the screen allows (wider than a phone), its edges fading into the black. */}
      {flash && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <img
            data-scare="face"
            src={SCARE_FACE.flash.src}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="high"
            className="block aspect-square h-[min(94svh,120vw)] w-auto max-w-none select-none opacity-0"
          />
        </div>
      )}
      <div aria-hidden="true" data-swarm="" className="pointer-events-none absolute inset-0 overflow-hidden">
        {swarm.map((item, index) => (
          <SwarmGhost key={index} item={item} />
        ))}
      </div>
      {/* The line, below the middle and over the swarm. */}
      <div className="flex w-full flex-col items-center px-6 pt-[calc(30svh+2rem)]">
        <p className="relative font-legend text-[clamp(1.75rem,1.2rem+2.4vw,3rem)] leading-none text-ghost-night">
          <span className="sr-only" role="status">
            {JUMP_SCARE.line}
          </span>
          <span aria-hidden="true" data-scare="line">
            {JUMP_SCARE.line}
          </span>
          <Quill attribute="data-scare" sizeClassName="h-[clamp(2.25rem,4vw,3.25rem)]" />
        </p>
      </div>
    </div>
  );
}

/** One full-length sheet ghost hanging from the top of the screen on a thin thread; it tilts from the thread's end. */
function SwarmGhost({ item }: { item: SwarmItem }) {
  const { crop } = GHOST_SHEET.full;
  return (
    <div
      data-swarm="item"
      data-sway={item.sway}
      data-look={item.variant.look.id}
      className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
      style={{ left: `${item.at * 100}%`, transformOrigin: '50% 0' }}
    >
      <div className="w-px bg-ghost-night/50" style={{ height: item.thread }} />
      <div style={{ ...variantStyle(item.variant), transformOrigin: '50% 0', height: item.height, aspectRatio: `${crop.width} / ${crop.height}`, opacity: item.variant.look.opacity }}>
        <GhostSheet version="full" className="block h-full w-full" look={item.variant.look} mirror={item.variant.mirror} />
      </div>
    </div>
  );
}
