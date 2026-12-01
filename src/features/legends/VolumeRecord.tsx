// src/features/legends/VolumeRecord.tsx
// The record's answer at the end of a legend: a rust rubber stamp, "THE RECORD", lands straight, then the correction
// is typed in plain ink on a clipped slip of plain paper. It plays the first time its page comes into view (`play`);
// a press on the slip finishes the typing; a page seen before shows it at once (`shown`). Before then (`waiting`) it
// keeps its place on the page but is not drawn, so the page never reflows. Reduced motion: both simply appear.

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { finishOnPress } from '@/lib/skip-typing';
import { MOTION_QUERIES, stampHit, tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';
import { typeElement } from '@/lib/typewriter';
import type { volumeClasses } from '@/features/legends/volume-measure';
import type { CaseLegend } from '@/types/case';

gsap.registerPlugin(useGSAP);

export type RecordState = 'waiting' | 'play' | 'shown';

interface VolumeRecordProps {
  legend: CaseLegend;
  classes: ReturnType<typeof volumeClasses>;
  state: RecordState;
  onPlayed: () => void;
}

export default function VolumeRecord({ legend, classes, state, onPlayed }: VolumeRecordProps) {
  const rootRef = useRef<HTMLElement>(null);
  const stampRef = useRef<HTMLSpanElement>(null);
  const slipRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const playedRef = useRef(onPlayed);
  useEffect(() => {
    playedRef.current = onPlayed;
  });

  useGSAP(
    () => {
      if (state !== 'play') {
        return;
      }
      const stamp = stampRef.current;
      const slip = slipRef.current;
      const text = textRef.current;
      if (stamp === null || slip === null || text === null) {
        return;
      }
      const reduced = typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches;
      if (reduced) {
        // The stamp is still heard; the stamp and the slip are simply there.
        emitStoryEvent({ type: 'stamp-hit' });
        playedRef.current();
        return;
      }
      const timeline = gsap.timeline({ onComplete: () => playedRef.current() });
      timeline.add(stampHit(stamp), 0);
      timeline.fromTo(slip, { opacity: 0, y: 6 }, { opacity: 1, y: 0, ...tween('paper.lift') }, '>-0.05');
      const typed = typeElement(timeline, text, timeline.duration());
      const stopSkip = finishOnPress(slip, timeline);
      return () => {
        stopSkip();
        timeline.kill();
        typed?.split.revert();
      };
    },
    { scope: rootRef, dependencies: [state], revertOnUpdate: true }
  );

  return (
    <section ref={rootRef} data-volume-record={state} aria-label="The record" className={classes.record}>
      <span ref={stampRef} data-volume-record-part="stamp" className={classes.stamp}>
        The record
      </span>
      {/* The slip takes its own press (finishing the typing), never a page turn. */}
      <div ref={slipRef} data-volume-record-part="slip" data-volume-stay="true" className={classes.slip}>
        <span aria-hidden="true" className="volume-slip-clip absolute -top-2 left-5" />
        <p ref={textRef} data-volume-record-part="text" className={classes.slipText}>
          {legend.record}
        </p>
      </div>
    </section>
  );
}
