// src/features/legends/FlipBook.tsx
// The volume's pages, turned by StPageFlip (npm "page-flip", MIT): real HTML pages with a curl and a moving shadow,
// two pages side by side or one in portrait. The book itself never moves; only a page turns, in place.
//
// The library moves the pages it is given into its own elements and removes them again when destroyed, so React never
// owns those elements: each leaf is a plain <div> made here, and React draws into it through a portal. The library is
// rebuilt only when the pages are cut again (a resize, the fonts arriving), at the reader's place.
//
// Ways to turn: drag or click a corner (the library), a click on the outer half of a page (here: the library's own
// click-anywhere is off, so a click on the text near the spine does nothing), a press anywhere on a phone's closed
// cover, a swipe on a phone (the library), and the arrow keys and the control bar (the driver). Each turn sounds
// `volume-turn`. A jump of more than two spreads riffles: three or four quick turns in a row under one sound.
//
// Two things the library does not do for itself, done here without touching it:
// - In portrait its own "previous page" aims at a point that is not on a page corner, so with click-to-turn off it
//   refuses; a turn asked for in code (the controls, the keys, a swipe) briefly allows it.
// - Its frame loop has no stop: `destroy()` leaves it running. A destroyed book's loop is let lapse (`stopFrameLoop`).

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { PageFlip, type FlipCorner, type FlippingState } from 'page-flip';
import { stopFrameLoop } from '@/features/legends/flip-frame-loop';
import { riffleTurns, spreadOf, volumeSpreads, type VolumeItem } from '@/lib/legend-volume';
import { MOTION } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

/** What the controls and the keys ask of either book (this one, or the reduced-motion FadeBook). */
export interface BookDriver {
  next: () => void;
  prev: () => void;
  /** Turn to the spread that holds item `index`: one turn, or a riffle for a long jump. */
  go: (index: number) => void;
}

export interface BookProps {
  items: readonly VolumeItem[];
  /** The item to open at. A later change is followed when it is not where the book already is. */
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

const TURN_MS = MOTION['book.turn'].duration * 1000;
const COVER_MS = MOTION['book.cover'].duration * 1000;
const RIFFLE_MS = MOTION['book.riffle'].duration * 1000;
/** A press that moved further than this (px) was a drag, not a click. */
const CLICK_SLOP = 6;

interface Leaves {
  items: readonly VolumeItem[];
  elements: HTMLElement[];
}

export default function FlipBook({ items, start, landscape, pageWidth, pageHeight, renderItem, onShow, onTurning, driver }: BookProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [leaves, setLeaves] = useState<Leaves | null>(null);
  // Read when the book is built, not followed: a turn must not rebuild it.
  const startRef = useRef(start);
  const showRef = useRef(onShow);
  const turningRef = useRef(onTurning);
  // The built book's own controls; the driver the parent holds calls through to them.
  const apiRef = useRef<(BookDriver & { follow: (index: number) => void }) | null>(null);
  useImperativeHandle(driver, () => ({
    next: () => apiRef.current?.next(),
    prev: () => apiRef.current?.prev(),
    go: index => apiRef.current?.go(index),
  }), []);
  // Before the book's own layout effect, so a rebuilt book reports to this render's callbacks.
  useLayoutEffect(() => {
    startRef.current = start;
    showRef.current = onShow;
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
    const cover = items[0]?.kind === 'cover';
    const elements = items.map((item, index) => {
      const leaf = document.createElement('div');
      leaf.className = `volume-leaf volume-leaf-${item.kind}`;
      leaf.dataset.volumeItem = String(index);
      if (item.kind === 'cover') {
        leaf.dataset.density = 'hard';
      }
      return leaf;
    });

    const book = new PageFlip(block, {
      width: pageWidth,
      height: pageHeight,
      size: 'fixed',
      autoSize: true,
      usePortrait: true,
      showCover: cover,
      startPage: startRef.current,
      flippingTime: TURN_MS,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      showPageCorners: true,
      // Only the corners turn on a click; the outer half of a page is handled below.
      disableFlipByClick: true,
      mobileScrollSupport: true,
      clickEventForward: true,
    });
    const settings = book.getSettings();

    let state: FlippingState = 'read';
    let shown = startRef.current;
    let live = true;
    /** A riffle under way: the spreads still to turn to, as their first items, and where it lands. */
    let riffle: { steps: number[]; target: number } | null = null;

    const onCover = () => cover && book.getCurrentPageIndex() === 0;
    /** The cover turns in its own time, and never lifts its corner on a hover; a page does both as a page does. */
    const settle = () => {
      settings.flippingTime = riffle !== null ? RIFFLE_MS : onCover() ? COVER_MS : TURN_MS;
      settings.showPageCorners = !onCover();
    };
    const report = (index: number) => {
      shown = index;
      showRef.current(index);
    };

    book.on('flip', event => {
      if (riffle !== null && riffle.steps.length > 0) {
        // A page the riffle passes is not a page the reader has seen: nothing is reported until it lands.
        return;
      }
      if (riffle !== null) {
        riffle = null;
      }
      settle();
      report(event.data);
    });
    book.on('changeState', event => {
      const was = state;
      state = event.data;
      const moving = state === 'flipping' || state === 'user_fold';
      if (moving && (was === 'read' || was === 'fold_corner') && riffle === null) {
        emitStoryEvent({ type: 'volume-turn' });
      }
      turningRef.current?.(moving);
      if (state === 'read' && riffle !== null && riffle.steps.length > 0) {
        // The next quick turn, once the library has finished landing this one.
        queueMicrotask(() => {
          if (!live || riffle === null) {
            return;
          }
          const next = riffle.steps.shift();
          if (next !== undefined) {
            book.flip(next, 'bottom');
          }
        });
      }
    });

    book.loadFromHTML(elements);
    // In portrait, the library's own previous-page point is not on a corner, so with click-to-turn off it refuses to
    // turn back (and a jump back is left half done). A turn asked for in code may always go.
    // (The controller exists once the pages are loaded.)
    const controller = book.getFlipController();
    const allowing = (turn: (corner: FlipCorner) => void) => (corner: FlipCorner) => {
      const was = settings.disableFlipByClick;
      settings.disableFlipByClick = false;
      try {
        turn(corner);
      } finally {
        settings.disableFlipByClick = was;
      }
    };
    controller.flipPrev = allowing(controller.flipPrev.bind(controller));
    controller.flipNext = allowing(controller.flipNext.bind(controller));

    // With no back cover, the library takes a last page alone in a spread for a board: it is paper, and curls.
    if (items.length > 1 && items[items.length - 1].kind === 'paper') {
      book.getPage(items.length - 1).setDensity('soft');
    }
    settle();
    setLeaves({ items, elements });

    const spreadsNow = () => volumeSpreads(items.length, { cover, landscape: book.getOrientation() === 'landscape' });
    /** Lands a turn under way at once, so a new one starts from where it lands. */
    const land = () => {
      if (book.getState() !== 'read') {
        book.getRender().finishAnimation();
      }
    };
    const endRiffle = () => {
      if (riffle === null) {
        return;
      }
      // Straight to where it was going. The turn in the air lands first, still unreported: the reader never stopped
      // on the page it passes.
      const { target } = riffle;
      land();
      riffle = null;
      const spreads = spreadsNow();
      if (spreadOf(spreads, book.getCurrentPageIndex()) !== spreadOf(spreads, target)) {
        book.turnToPage(target);
      }
      settle();
    };
    const turn = (direction: 'next' | 'prev') => {
      endRiffle();
      land();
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
        endRiffle();
        land();
        const spreads = spreadsNow();
        const from = spreadOf(spreads, book.getCurrentPageIndex());
        const to = spreadOf(spreads, index);
        const turns = riffleTurns(to - from);
        if (turns <= 1) {
          book.flip(index, 'bottom');
          return;
        }
        // The last few spreads before the target, then the target: each a quick turn.
        const direction = Math.sign(to - from);
        const steps = Array.from({ length: turns }, (_, at) => spreads[to - direction * (turns - 1 - at)][0]);
        riffle = { steps, target: index };
        settle();
        emitStoryEvent({ type: 'volume-turn' });
        book.flip(riffle.steps.shift() ?? index, 'bottom');
      },
      follow: index => {
        const spreads = spreadsNow();
        if (riffle === null && book.getState() === 'read' && spreadOf(spreads, index) !== spreadOf(spreads, shown)) {
          book.turnToPage(index);
          settle();
        }
      },
    };

    // A click on the outer half of a page turns it, and a press anywhere on the closed cover opens it. Not a drag,
    // not a corner (the library turns those), not a button.
    let downAt: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      downAt = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('button, a, input, [data-volume-stay]') != null) {
        return;
      }
      if (downAt !== null && Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) > CLICK_SLOP) {
        return;
      }
      if (book.getState() !== 'read' || state !== 'read' || riffle !== null) {
        return;
      }
      if (onCover()) {
        book.flipNext('bottom');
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

    return () => {
      live = false;
      if (riffle !== null) {
        // Rebuilt mid-riffle (the fonts arrived, a resize): the reader was on the way to the target, so that is
        // their place; the new book follows it.
        const { target } = riffle;
        riffle = null;
        showRef.current(target);
      }
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('click', onClick);
      apiRef.current = null;
      book.destroy();
      stopFrameLoop(book);
    };
  }, [items, landscape, pageWidth, pageHeight]);

  // The reader's place moved without a turn here (it was kept across a new cut): open there.
  useLayoutEffect(() => {
    apiRef.current?.follow(start);
  }, [start]);

  const width = landscape ? pageWidth * 2 : pageWidth;
  return (
    <div ref={hostRef} data-volume-book="flip" className="volume-book relative" style={{ width, height: pageHeight }}>
      {leaves !== null && leaves.items === items && leaves.elements.map((element, index) => createPortal(renderItem(items[index], index), element, `leaf-${index}`))}
    </div>
  );
}
