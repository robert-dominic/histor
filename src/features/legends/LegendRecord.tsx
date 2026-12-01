// src/features/legends/LegendRecord.tsx
// The correction waits below the telling. It is not another newspaper section: a rust stamp lands, then the record is
// typed onto its own clipped slip. Under reduced motion both arrive plainly.

import { useEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { finishOnPress } from '@/lib/skip-typing';
import { MOTION_QUERIES, stampHit, tween } from '@/lib/motion';
import { typeElement } from '@/lib/typewriter';
import type { CaseLegend } from '@/types/case';

gsap.registerPlugin(useGSAP);

interface LegendRecordProps {
  legend: CaseLegend;
  scrollRoot: RefObject<HTMLElement | null>;
}

export default function LegendRecord({ legend, scrollRoot }: LegendRecordProps) {
  const rootRef = useRef<HTMLElement>(null);
  const stampRef = useRef<HTMLSpanElement>(null);
  const slipRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [seen, setSeen] = useState(false);

  // The correction only arrives once the reader reaches it. Browsers without IntersectionObserver keep the text
  // available rather than hiding a record behind an unsupported feature.
  useEffect(() => {
    const target = rootRef.current;
    if (target === null) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { root: scrollRoot.current, threshold: 0.25 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [scrollRoot]);

  useGSAP(
    () => {
      if (!seen) {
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
        gsap.set([stamp, slip], { opacity: 1 });
        return;
      }
      const timeline = gsap.timeline();
      timeline.add(stampHit(stamp), 0);
      timeline.fromTo(slip, { opacity: 0, y: 8 }, { opacity: 1, y: 0, ...tween('paper.lift') }, 0);
      const typed = typeElement(timeline, text, timeline.duration());
      const stopSkip = finishOnPress(slip, timeline);
      return () => {
        stopSkip();
        typed?.split.revert();
      };
    },
    { scope: rootRef, dependencies: [seen], revertOnUpdate: true }
  );

  return (
    <section ref={rootRef} data-legend-record={seen ? 'shown' : 'waiting'} className="mt-12 border-t border-ink/15 pt-8">
      <span ref={stampRef} data-legend-record="stamp" className="rubber-stamp text-[0.875rem]">
        The record
      </span>
      <div ref={slipRef} data-legend-record="slip" className="legend-record-slip relative mt-5 max-w-[37rem] px-5 pt-6 pb-5">
        <span aria-hidden="true" className="legend-slip-clip absolute -top-2 left-5" />
        <p className="sr-only">The record: {legend.record}</p>
        <p ref={textRef} data-legend-record="text" className="font-record text-[1.125rem] leading-[1.65] text-ink">
          {legend.record}
        </p>
      </div>
    </section>
  );
}
