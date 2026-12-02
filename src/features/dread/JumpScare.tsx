// src/features/dread/JumpScare.tsx
// The one jump scare (dread pass, 8). After the case is closed, if the player relied on a legend: the screen cuts to
// black for a beat; the ghost (GhostFace) is there in the centre, about 30% of the screen tall, and its small dark "o"
// opens (the only time the ghost has a mouth); a sharp, short sting plays (the loudest moment in the app, and still
// capped: `SAMPLES['jump-sting']`); a swarm of ghosts drops on threads; the pen writes under it, "You trusted a
// legend."; then it clears and the reveal goes on as before (`onDone`). Under reduced motion there is no cut and no sting: the line simply appears, and
// goes. It covers everything while it plays; the line is announced to screen readers.
import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import GhostFace from '@/features/dread/GhostFace';
import Quill from '@/components/Quill';
import { swarmLayout, variantStyle, type SwarmItem } from '@/lib/face-looks';
import { FACE_MOUTH } from '@/lib/face-gaze';
import { JUMP_SCARE } from '@/lib/jump-scare';
import { SWARM } from '@/lib/face-looks';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { createQuillWriter, splitForQuill } from '@/lib/quill-writing';
import { emitStoryEvent } from '@/lib/story-events';

gsap.registerPlugin(useGSAP);

/** The pen's letters a second, under the eye. */
const PEN_RATE = 16;

export default function JumpScare({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const swarm = useMemo(() => swarmLayout(), []);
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
        // No cut and no sting: the line simply appears (the ghost simply there, its "o" open), and goes.
        gsap.set(root.querySelector('[data-face="svg"]'), { opacity: 1 });
        // The swarm hangs still: no drop, no sway.
        emitStoryEvent({ type: 'eye' });
        gsap
          .timeline({ onComplete: finish })
          .fromTo(root, { opacity: 0 }, { opacity: 1, ...tween('ink.in') })
          .to(root, { opacity: 0, ...tween('ink.out') }, `+=${JUMP_SCARE.quietHold}`);
        return;
      }
      const face = root.querySelector('[data-face="svg"]');
      const mouth = face?.querySelector('[data-face="mouth"]') ?? null;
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
      // A beat; then the ghost is there, all at once, and the sting; its "o" opens.
      const opensAt = tween('dread.cut').duration + JUMP_SCARE.beat;
      timeline.call(() => emitStoryEvent({ type: 'jump-sting' }), undefined, opensAt);
      timeline.fromTo(face, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, ...tween('dread.blink') }, opensAt);
      if (mouth !== null) {
        timeline.fromTo(mouth, { scaleY: 0.15, scaleX: 0.7, svgOrigin: `${FACE_MOUTH.x} ${FACE_MOUTH.y}` }, { scaleY: 1, scaleX: 1, svgOrigin: `${FACE_MOUTH.x} ${FACE_MOUTH.y}`, ...tween('dread.lid') }, opensAt + tween('dread.blink').duration);
      }
      // The swarm: one eye sound for all, then the ghosts drop one after another and sway.
      timeline.call(() => emitStoryEvent({ type: 'eye' }), undefined, opensAt);
      const drop = tween('swarm.drop');
      items.forEach((item, index) => {
        const sway = tween('swarm.sway');
        timeline.to(item, { y: 0, ...drop }, opensAt + index * SWARM.stagger);
        timeline.call(
          () => {
            const amount = Number(item.dataset.sway ?? 3);
            gsap.set(item, { rotation: -amount });
            sways.push(gsap.to(item, { rotation: amount, duration: sway.duration * (0.85 + (index % 3) * 0.15), ease: sway.ease, yoyo: true, repeat: -1 }));
          },
          undefined,
          opensAt + index * SWARM.stagger + drop.duration
        );
      });
      // The pen writes under it.
      let at = opensAt + tween('dread.lid').duration / 2;
      if (split !== null && point !== null && body !== null) {
        const letters = split.chars as HTMLElement[];
        at += createQuillWriter(point, body).write(timeline, letters, at, PEN_RATE);
      }
      // It holds; then it fades into the dark, and the dark clears.
      // The swarm rises away as the moment ends.
      timeline.call(() => sways.splice(0).forEach(sway => sway.kill()), undefined, at + JUMP_SCARE.hold);
      timeline.to(items, { y: away, ...tween('swarm.rise'), stagger: 0.05 }, at + JUMP_SCARE.hold);
      timeline.to(face, { opacity: 0, ...tween('dread.lid') }, at + JUMP_SCARE.hold);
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
    <div ref={rootRef} data-scare="" className="fixed inset-0 z-[85] grid place-items-center bg-black opacity-0">
      <div className="flex w-full flex-col items-center gap-8 px-6">
        {/* About 30% of the screen's height. */}
        <GhostFace className="block h-[30svh] w-auto opacity-0" mouth />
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
      <div aria-hidden="true" data-swarm="" className="pointer-events-none absolute inset-0 overflow-hidden">
        {swarm.map((item, index) => (
          <SwarmFace key={index} item={item} />
        ))}
      </div>
    </div>
  );
}

/** One ghost hanging from the top of the screen on a thin thread. */
function SwarmFace({ item }: { item: SwarmItem }) {
  const style = variantStyle(item.variant);
  return (
    <div
      data-swarm="item"
      data-sway={item.sway}
      data-look={item.variant.look.id}
      className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
      style={{ left: `${item.at * 100}%`, transformOrigin: '50% 0' }}
    >
      <div className="w-px bg-ghost-night/50" style={{ height: item.thread }} />
      <div style={{ ...style, height: item.height, aspectRatio: '61 / 100', opacity: item.variant.look.opacity }}>
        <GhostFace className="block h-full w-full" look={item.variant.look} mirror={item.variant.mirror} />
      </div>
    </div>
  );
}
