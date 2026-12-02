// src/features/dread/EyeWatcher.tsx
// The ghost (GhostSheet, the grey sheet picture's head and shoulders). On a case's story or desk it peeks in from a
// random edge of the screen (left, right, top or bottom, near a corner) after 30 seconds of activity, then every 60 to
// 90 seconds on the story and 30 to 60 on the desk, doubled on a phone (eye-watch.ts), for 3 to 5 seconds, then fades
// away. It may lie over the floor, the board or the story's picture; it never appears while a modal (an open file, a
// guide, a card) is up. The points of light in its eye holes follow the cursor. The eye sound comes with it.
// The legends room has its own, rarer ghost: the first after about 45 seconds of activity there, then every 60 to 90
// (doubled on a phone), peeking only from the room's left or right edge, never over the book's pages, with the same
// breath of a sound, quieter. Never on the report. In development, ?face=now shows it at once.
// Under reduced motion it never appears. A one-second timer counts activity; nothing runs between appearances. Its
// picture is fetched once a case page is open, so it never fades in empty.
import { isLoading } from '@/lib/loading';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import GhostSheet from '@/features/dread/GhostSheet';
import { pickFaceVariant, variantStyle, type FaceVariant } from '@/lib/face-looks';
import { EYE, LEGENDS_EYE, eyePlacement, eyeDue, faceForced, legendsPlacement, nextEyeAt, slideFrom, type EyePlacement } from '@/lib/eye-watch';
import { preloadGhostPeek } from '@/lib/ghost-preload';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { isStoryReading } from '@/lib/story-reading';
import { narrator } from '@/lib/sound';
import { emitStoryEvent } from '@/lib/story-events';

/** The pages it may appear on: a case's story, its desk and its legends room. Never the results page (/case/:id/report). */
const onDesk = () => /\/files(\/|$)/.test(window.location.pathname);
const onLegends = () => /^\/case\/[^/]+\/legends\/?$/.test(window.location.pathname);
const isPhone = () => window.innerWidth < 768;
const onCasePage = () => window.location.pathname.startsWith('/case/') && !/\/report\/?$/.test(window.location.pathname);

/** Where the ghost may peek into the legends room now: beside the book, never over it; null when there is no room. */
function legendsPlace(): EyePlacement | null {
  const book = document.querySelector('[data-volume="frame"]');
  if (book === null) {
    return null;
  }
  const room = book.closest('section')?.getBoundingClientRect();
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  return legendsPlacement(viewport, book.getBoundingClientRect(), room ?? { left: 0, top: 0, right: viewport.width, bottom: viewport.height });
}

interface Showing {
  place: EyePlacement;
  variant: FaceVariant;
  legends: boolean;
}

export default function EyeWatcher() {
  const [showing, setShowing] = useState<Showing | null>(null);
  const faceRef = useRef<HTMLDivElement>(null);

  // Activity, counted once a second; the ghost when it is due and a clear place at an edge is found.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    let lastInput = 0;
    // The story and the desk share one count; the legends room keeps its own, so its first ghost waits for its own time.
    const clock = { case: { active: 0, nextAt: 0 }, legends: { active: 0, nextAt: 0 } };
    let open = false;
    const input = () => {
      lastInput = performance.now();
    };
    // Captured, so nothing in the page can swallow them; scrolling counts too (the story scrolls itself in autoplay).
    const inputs = ['pointermove', 'mousemove', 'pointerdown', 'click', 'keydown', 'wheel', 'touchstart', 'touchmove', 'scroll'] as const;
    inputs.forEach(type => window.addEventListener(type, input, { passive: true, capture: true }));
    input();
    let forcedFor = '';
    /** Shows it at `place`, if there is one, and schedules the next. */
    const show = (legends: boolean, place: EyePlacement | null): void => {
      if (place === null) {
        return;
      }
      const count = legends ? clock.legends : clock.case;
      open = true;
      count.nextAt = nextEyeAt(count.active, Math.random, !legends && onDesk(), isPhone());
      setShowing({ place, variant: pickFaceVariant(), legends });
    };
    const placeFor = (legends: boolean) => (legends ? legendsPlace() : eyePlacement({ width: window.innerWidth, height: window.innerHeight }));
    const tick = setInterval(() => {
      if (onCasePage()) {
        preloadGhostPeek();
      }
      const legends = onLegends();
      const forced = faceForced(window.location.search, import.meta.env.DEV) && forcedFor !== window.location.href;
      if (forced && !open && onCasePage() && !isLoading() && document.querySelector('[aria-modal="true"]') === null) {
        forcedFor = window.location.href;
        show(legends, placeFor(legends));
        return;
      }
      if (document.visibilityState === 'hidden' || isLoading() || performance.now() - lastInput > EYE.activeWithin * 1000) {
        return;
      }
      const count = legends ? clock.legends : clock.case;
      count.active += 1;
      // Never while the story reads itself (autoplay) or a narration clip plays.
      const first = legends ? LEGENDS_EYE.firstAfter : EYE.firstAfter;
      if (open || !onCasePage() || isStoryReading() || narrator.playing !== null || !eyeDue(count.active, count.nextAt, first) || document.querySelector('[aria-modal="true"]') !== null) {
        return;
      }
      show(legends, placeFor(legends));
    }, 1000);
    const done = () => {
      open = false;
    };
    window.addEventListener('histor:eye-closed', done);
    return () => {
      clearInterval(tick);
      inputs.forEach(type => window.removeEventListener(type, input, { capture: true }));
      window.removeEventListener('histor:eye-closed', done);
    };
  }, []);

  // One showing: it slides in a little from its edge as it fades in, stays 3 to 5 seconds (its eyes follow the
  // cursor), then slides back and fades.
  useEffect(() => {
    const root = faceRef.current;
    if (showing === null || root === null) {
      return;
    }
    // Its sound, through the event table, so the switch silences it; the legends room's is quieter still.
    emitStoryEvent(showing.legends ? { type: 'eye', room: 'legends' } : { type: 'eye' });
    const [low, high] = EYE.showFor;
    const stay = low + Math.random() * (high - low);
    const from = slideFrom(showing.place.edge);
    const fade = tween('dread.lid');
    const timeline = gsap.timeline({
      onComplete: () => {
        setShowing(null);
        window.dispatchEvent(new Event('histor:eye-closed'));
      },
    });
    timeline
      .fromTo(root, { opacity: 0, ...from }, { opacity: showing.variant.look.opacity, x: 0, y: 0, ...fade })
      .to(root, { opacity: 0, ...from, ...fade }, `+=${Math.max(0, stay - fade.duration)}`);
    return () => {
      timeline.kill();
    };
  }, [showing]);

  // Leaving for a page where it may not be (the report, or out of the case), or into or out of the legends room
  // (where it keeps clear of the book) while it shows: it goes at once.
  useEffect(() => {
    if (showing === null) {
      return;
    }
    const check = setInterval(() => {
      if (!onCasePage() || onLegends() !== showing.legends) {
        setShowing(null);
        window.dispatchEvent(new Event('histor:eye-closed'));
      }
    }, 250);
    return () => clearInterval(check);
  }, [showing]);

  if (showing === null) {
    return null;
  }
  const { place, variant } = showing;
  return (
    <div
      ref={faceRef}
      aria-hidden="true"
      data-eye-showing=""
      data-eye-edge={place.edge}
      data-eye-room={showing.legends ? 'legends' : 'case'}
      className="pointer-events-none fixed z-[44] opacity-0"
      style={{ left: place.left, top: place.top, width: EYE.width, height: EYE.height }}
    >
      <div className="h-full w-full" data-eye-look={variant.look.id} style={variantStyle(variant)}>
        <GhostSheet version="peek" className="block h-full w-full" look={variant.look} mirror={variant.mirror} />
      </div>
    </div>
  );
}
