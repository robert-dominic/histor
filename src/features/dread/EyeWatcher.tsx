// src/features/dread/EyeWatcher.tsx
// The face. Every 12 to 20 seconds of activity (the first after 8; eye-watch.ts), on any /case/ page, it peeks in from
// a random edge of the screen (left, right, top or bottom, near a corner) for 3 to 5 seconds, then fades away. It is
// the whole picture, clear, its eye holes and mouth glowing faintly from inside and its eyes following the cursor. It
// may lie over the floor, the board or the story's picture; it never appears while a modal (an open file, a guide, a
// card) is up. In development, ?face=now shows it at once. The eye sound comes with it.
// Under reduced motion it never appears. A one-second timer counts activity; nothing runs between appearances.
import { isLoading } from '@/lib/loading';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Face from '@/features/dread/Face';
import { pickFaceVariant, variantStyle, type FaceVariant } from '@/lib/face-looks';
import { EYE, eyePlacement, eyeDue, faceForced, nextEyeAt, slideFrom, type EyePlacement } from '@/lib/eye-watch';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { isStoryReading } from '@/lib/story-reading';
import { narrator } from '@/lib/sound';
import { emitStoryEvent } from '@/lib/story-events';

/** The pages it may appear on: a case's story and its desk. Never the results page (/case/:id/report). */
const onDesk = () => /\/files(\/|$)/.test(window.location.pathname);
const isPhone = () => window.innerWidth < 768;
const onCasePage = () => window.location.pathname.startsWith('/case/') && !/\/(report|legends)\/?$/.test(window.location.pathname);

export default function EyeWatcher() {
  const [showing, setShowing] = useState<EyePlacement | null>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const [variant, setVariant] = useState<FaceVariant | null>(null);

  // Activity, counted once a second; the face when it is due and a clear place at an edge is found.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    let lastInput = 0;
    let active = 0;
    let nextAt = 0;
    let open = false;
    const input = () => {
      lastInput = performance.now();
    };
    // Captured, so nothing in the page can swallow them; scrolling counts too (the story scrolls itself in autoplay).
    const inputs = ['pointermove', 'mousemove', 'pointerdown', 'click', 'keydown', 'wheel', 'touchstart', 'touchmove', 'scroll'] as const;
    inputs.forEach(type => window.addEventListener(type, input, { passive: true, capture: true }));
    input();
    let forcedFor = '';
    const tick = setInterval(() => {
      const forced = faceForced(window.location.search, import.meta.env.DEV) && forcedFor !== window.location.href;
      if (forced && !open && onCasePage() && !isLoading() && document.querySelector('[aria-modal="true"]') === null) {
        forcedFor = window.location.href;
        open = true;
        nextAt = nextEyeAt(active, Math.random, onDesk(), isPhone());
        setVariant(pickFaceVariant());
        setShowing(eyePlacement({ width: window.innerWidth, height: window.innerHeight }));
        return;
      }
      if (document.visibilityState === 'hidden' || isLoading() || performance.now() - lastInput > EYE.activeWithin * 1000) {
        return;
      }
      active += 1;
      // Never while the story reads itself (autoplay) or a narration clip plays.
      if (open || !onCasePage() || isStoryReading() || narrator.playing !== null || !eyeDue(active, nextAt) || document.querySelector('[aria-modal="true"]') !== null) {
        return;
      }
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      open = true;
      nextAt = nextEyeAt(active, Math.random, onDesk(), isPhone());
      setVariant(pickFaceVariant());
      setShowing(eyePlacement(viewport));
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
    emitStoryEvent({ type: 'eye' });
    const [low, high] = EYE.showFor;
    const stay = low + Math.random() * (high - low);
    const from = slideFrom(showing.edge);
    const fade = tween('dread.lid');
    const timeline = gsap.timeline({
      onComplete: () => {
        setShowing(null);
        window.dispatchEvent(new Event('histor:eye-closed'));
      },
    });
    timeline
      .fromTo(root, { opacity: 0, ...from }, { opacity: variant?.look.opacity ?? 1, x: 0, y: 0, ...fade })
      .to(root, { opacity: 0, ...from, ...fade }, `+=${Math.max(0, stay - fade.duration)}`);
    return () => {
      timeline.kill();
    };
  }, [showing, variant]);

  if (showing === null || variant === null) {
    return null;
  }
  return (
    <div
      ref={faceRef}
      aria-hidden="true"
      data-eye-showing=""
      data-eye-edge={showing.edge}
      className="pointer-events-none fixed z-[44] opacity-0"
      style={{ left: showing.left, top: showing.top, width: EYE.width, height: EYE.height }}
    >
      <div className="h-full w-full" data-eye-look={variant.look.id} style={variantStyle(variant)}>
        <Face className="block h-full w-full" mirror={variant.mirror} />
      </div>
    </div>
  );
}
