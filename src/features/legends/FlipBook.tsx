// src/features/legends/FlipBook.tsx
// The volume's pages, turned by StPageFlip (npm "page-flip", MIT): real HTML pages with a curl and a moving shadow,
// two pages side by side or one in portrait. The book itself never moves; only a page turns, in place.
//
// The library moves the pages it is given into its own elements and removes them again when destroyed, so React never
// owns those elements: each leaf is a plain <div> made here, and React draws into it through a portal. The library is
// rebuilt only when the pages are cut again (a resize, the fonts arriving), at the reader's place.
//
// Ways to turn: drag or click a corner (the library), a click on the outer half of a page (here: the library's own
// click-anywhere is off, so a click on the text near the spine does nothing), a swipe on a phone (the library), and the
// arrow keys and the control bar (the driver). Each turn sounds `volume-turn`. On a first arrival the cover turns open
// once; a press anywhere finishes or skips it.

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { PageFlip, type FlippingState } from 'page-flip';
import type { VolumeItem } from '@/lib/legend-volume';
import { MOTION, STEP } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

/** What the controls and the keys ask of either book (this one, or the reduced-motion FadeBook). */
export interface BookDriver {
  next: () => void;
  prev: () => void;
  /** Turn to the spread that holds item `index`. */
  go: (index: number) => void;
}

export interface BookProps {
  items: readonly VolumeItem[];
  /** The item to open at. */
  start: number;
  landscape: boolean;
  pageWidth: number;
  pageHeight: number;
  renderItem: (item: VolumeItem, index: number) => ReactNode;
  /** The item now showing first in its spread, after every turn. */
  onShow: (index: number) => void;
  /** A page is moving (turning, or held by a drag), or the book is still again. */
  onTurning?: (turning: boolean) => void;
  driver: Ref<BookDriver>;
}

interface FlipBookProps extends BookProps {
  /** Turn the cover open once, as the page arrives. */
  intro: boolean;
  onIntroDone: () => void;
}

const TURN_MS = MOTION['book.turn'].duration * 1000;
const COVER_MS = MOTION['book.cover'].duration * 1000;
/** A press that moved further than this (px) was a drag, not a click. */
const CLICK_SLOP = 6;

interface Leaves {
  items: readonly VolumeItem[];
  elements: HTMLElement[];
}

export default function FlipBook({ items, start, landscape, pageWidth, pageHeight, renderItem, onShow, onTurning, driver, intro, onIntroDone }: FlipBookProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [leaves, setLeaves] = useState<Leaves | null>(null);
  // Read when the book is built, not followed: a turn must not rebuild it.
  const startRef = useRef(start);
  const introRef = useRef(intro);
  const showRef = useRef(onShow);
  const introDoneRef = useRef(onIntroDone);
  const turningRef = useRef(onTurning);
  // The built book's own controls; the driver the parent holds calls through to them.
  const apiRef = useRef<BookDriver | null>(null);
  useImperativeHandle(driver, () => ({
    next: () => apiRef.current?.next(),
    prev: () => apiRef.current?.prev(),
    go: index => apiRef.current?.go(index),
  }), []);
  // Before the book's own layout effect, so a rebuilt book reports to this render's callbacks.
  useLayoutEffect(() => {
    startRef.current = start;
    introRef.current = intro;
    showRef.current = onShow;
    introDoneRef.current = onIntroDone;
    turningRef.current = onTurning;
  });

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (host === null || items.length === 0) {
      return;
    }
    const block = document.createElement('div');
    block.className = 'volume-flip';
    host.append(block);
    const elements = items.map((item, index) => {
      const leaf = document.createElement('div');
      leaf.className = `volume-leaf volume-leaf-${item.kind}`;
      leaf.dataset.volumeItem = String(index);
      if (item.kind === 'cover' || item.kind === 'back') {
        leaf.dataset.density = 'hard';
      }
      return leaf;
    });

    const playIntro = introRef.current && startRef.current === 0;
    const book = new PageFlip(block, {
      width: pageWidth,
      height: pageHeight,
      size: 'fixed',
      autoSize: true,
      usePortrait: true,
      showCover: true,
      startPage: playIntro ? 0 : startRef.current,
      flippingTime: TURN_MS,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      showPageCorners: true,
      // Only the corners turn on a click; the outer half of a page is handled below.
      disableFlipByClick: true,
      mobileScrollSupport: true,
      clickEventForward: true,
    });

    let state: FlippingState = 'read';
    let swallowClick = false;
    let opening: gsap.core.Tween | null = null;
    let introLive = playIntro;
    const introListeners = new AbortController();

    const endIntro = () => {
      if (!introLive) {
        return;
      }
      introLive = false;
      opening?.kill();
      opening = null;
      book.getSettings().flippingTime = TURN_MS;
      introListeners.abort();
      introDoneRef.current();
    };
    // A press during the opening: before the cover moves, it is simply open; while it turns, the turn ends at once.
    const skipIntro = () => {
      if (!introLive) {
        return;
      }
      swallowClick = true;
      if (opening !== null) {
        opening.kill();
        opening = null;
        book.turnToPage(1);
      } else if (book.getState() !== 'read') {
        book.getRender().finishAnimation();
      }
      endIntro();
    };

    book.on('flip', event => {
      showRef.current(event.data);
      if (introLive && event.data > 0) {
        endIntro();
      }
    });
    book.on('changeState', event => {
      const was = state;
      state = event.data;
      const moving = state === 'flipping' || state === 'user_fold';
      if (moving && (was === 'read' || was === 'fold_corner')) {
        emitStoryEvent({ type: 'volume-turn' });
      }
      turningRef.current?.(moving);
    });
    book.loadFromHTML(elements);
    setLeaves({ items, elements });

    const turn = (direction: 'next' | 'prev') => {
      if (introLive) {
        skipIntro();
        return;
      }
      if (book.getState() !== 'read') {
        // Mid-turn: land it, then turn on from where it lands.
        book.getRender().finishAnimation();
      }
      if (direction === 'next') {
        book.flipNext('bottom');
      } else {
        book.flipPrev('bottom');
      }
    };
    apiRef.current = {
      next: () => turn('next'),
      prev: () => turn('prev'),
      go: index => {
        if (introLive) {
          skipIntro();
        }
        if (book.getState() !== 'read') {
          book.getRender().finishAnimation();
        }
        book.flip(index, 'bottom');
      },
    };

    // A click on the outer half of a page turns it. Not a drag, not a corner (the library turns those), not a button.
    let downAt: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      downAt = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false;
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('button, a, input, [data-volume-stay]') != null) {
        return;
      }
      if (downAt !== null && Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) > CLICK_SLOP) {
        return;
      }
      if (book.getState() !== 'read' || state !== 'read') {
        return;
      }
      const box = host.getBoundingClientRect();
      if (box.width <= 0) {
        return;
      }
      const x = (event.clientX - box.left) / box.width;
      const spread = book.getOrientation() === 'landscape';
      if (spread ? x < 0.25 : x < 0.5) {
        book.flipPrev('bottom');
      } else if (spread ? x > 0.75 : x >= 0.5) {
        book.flipNext('bottom');
      }
    };
    host.addEventListener('pointerdown', onPointerDown);
    host.addEventListener('click', onClick);

    if (playIntro) {
      window.addEventListener('pointerdown', skipIntro, { capture: true, signal: introListeners.signal });
      window.addEventListener('keydown', skipIntro, { capture: true, signal: introListeners.signal });
      // A breath on the closed book, then the cover turns open (the page's one big moment).
      opening = gsap.delayedCall(STEP.base, () => {
        opening = null;
        book.getSettings().flippingTime = COVER_MS;
        book.flipNext('bottom');
      });
    }

    return () => {
      endIntro();
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('click', onClick);
      apiRef.current = null;
      book.destroy();
      // The library's frame loop has no stop: from here it draws nothing.
      (book.getRender() as unknown as { render: () => void }).render = () => undefined;
    };
  }, [items, landscape, pageWidth, pageHeight]);

  const width = landscape ? pageWidth * 2 : pageWidth;
  return (
    <div ref={hostRef} data-volume-book="flip" className="volume-book relative" style={{ width, height: pageHeight }}>
      {leaves !== null && leaves.items === items && leaves.elements.map((element, index) => createPortal(renderItem(items[index], index), element, `leaf-${index}`))}
    </div>
  );
}
