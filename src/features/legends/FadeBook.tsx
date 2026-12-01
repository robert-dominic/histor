// src/features/legends/FadeBook.tsx
// The volume under reduced motion: the same pages and the same ways to turn (the outer half of a page, a swipe, the
// keys and the control bar), but no curl and no cover. The open book shows one spread (or one page on a phone), and a
// turn swaps it with a short fade.

import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { BookProps } from '@/features/legends/FlipBook';
import { spreadOf, volumeSpreads } from '@/lib/legend-volume';
import { tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

gsap.registerPlugin(useGSAP);

/** A swipe must travel this far sideways (px), and further than it travels up or down. */
const SWIPE_MIN = 40;

export default function FadeBook({ items, start, landscape, pageWidth, pageHeight, renderItem, onShow, driver }: BookProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const spreads = useMemo(() => volumeSpreads(items.length, { covers: false, landscape }), [items.length, landscape]);
  const [place, setPlace] = useState({ items, spread: spreadOf(spreads, start) });
  // Cut again (a resize): open where the reader was, as the parent says.
  const spread = place.items === items ? place.spread : spreadOf(spreads, start);
  const shown = spreads[spread] ?? spreads[0] ?? [];
  const firstShown = shown[0] ?? 0;

  useEffect(() => {
    onShow(firstShown);
  }, [firstShown, onShow]);

  const to = (next: number) => {
    const bounded = Math.max(0, Math.min(spreads.length - 1, next));
    if (bounded === spread) {
      return;
    }
    emitStoryEvent({ type: 'volume-turn' });
    setPlace({ items, spread: bounded });
  };
  const turnBy = (direction: 'next' | 'prev') => to(direction === 'next' ? spread + 1 : spread - 1);
  useImperativeHandle(driver, () => ({
    next: () => turnBy('next'),
    prev: () => turnBy('prev'),
    go: index => to(spreadOf(spreads, index)),
  }));

  useGSAP(
    () => {
      gsap.fromTo('[data-volume-spread]', { opacity: 0 }, { opacity: 1, ...tween('page.fade') });
    },
    { scope: rootRef, dependencies: [spread, items] }
  );

  const downAt = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const width = landscape ? pageWidth * 2 : pageWidth;
  return (
    <div
      ref={rootRef}
      data-volume-book="fade"
      className="volume-book relative"
      style={{ width, height: pageHeight, touchAction: 'pan-y' }}
      onPointerDown={event => {
        downAt.current = { x: event.clientX, y: event.clientY };
        swiped.current = false;
      }}
      onPointerUp={event => {
        const from = downAt.current;
        downAt.current = null;
        if (from === null || event.pointerType === 'mouse') {
          return;
        }
        const dx = event.clientX - from.x;
        if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(event.clientY - from.y)) {
          swiped.current = true;
          turnBy(dx < 0 ? 'next' : 'prev');
        }
      }}
      onClick={event => {
        if (swiped.current) {
          swiped.current = false;
          return;
        }
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('button, a, input, [data-volume-stay]') != null) {
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        if (box.width <= 0) {
          return;
        }
        const x = (event.clientX - box.left) / box.width;
        if (landscape ? x < 0.25 : x < 0.5) {
          turnBy('prev');
        } else if (landscape ? x > 0.75 : x >= 0.5) {
          turnBy('next');
        }
      }}
    >
      <div data-volume-spread={spread} className="absolute inset-0 flex">
        {(landscape ? [shown[0], shown[1]] : [shown[0]]).map((index, slot) => (
          <div key={slot} data-volume-item={index ?? 'none'} className="volume-leaf relative h-full" style={{ width: pageWidth }}>
            {index !== undefined && items[index] !== undefined && renderItem(items[index], index)}
          </div>
        ))}
      </div>
    </div>
  );
}
