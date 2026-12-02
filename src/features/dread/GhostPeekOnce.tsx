// src/features/dread/GhostPeekOnce.tsx
// The ghost peeks in once: after a moment the grey sheet's head and shoulders (GhostSheet) slides in from a screen
// edge, in one of its looks, with the eye sound, stays 3 to 5 seconds and goes. Never under reduced motion. Used by the
// pages that are not a case (the 404 and a sealed case's page).
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import GhostSheet from '@/features/dread/GhostSheet';
import { pickFaceVariant, variantStyle, type FaceVariant } from '@/lib/face-looks';
import { EYE, eyePlacement, slideFrom, type EyePlacement } from '@/lib/eye-watch';
import { preloadGhostPeek } from '@/lib/ghost-preload';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

/** How long the ghost waits before it peeks in (ms). */
export const PEEK_AFTER = 1800;

export default function GhostPeekOnce() {
  const faceRef = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState<{ place: EyePlacement; variant: FaceVariant } | null>(null);

  // The ghost, once; its picture is fetched while it waits.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    preloadGhostPeek();
    const timer = window.setTimeout(() => {
      setPeek({ place: eyePlacement({ width: window.innerWidth, height: window.innerHeight }), variant: pickFaceVariant() });
    }, PEEK_AFTER);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const root = faceRef.current;
    if (peek === null || root === null) {
      return;
    }
    emitStoryEvent({ type: 'eye' });
    const [low, high] = EYE.showFor;
    const stay = low + Math.random() * (high - low);
    const from = slideFrom(peek.place.edge);
    const fade = tween('dread.lid');
    const timeline = gsap
      .timeline({ onComplete: () => setPeek(null) })
      .fromTo(root, { opacity: 0, ...from }, { opacity: peek.variant.look.opacity, x: 0, y: 0, ...fade })
      .to(root, { opacity: 0, ...from, ...fade }, `+=${Math.max(0, stay - fade.duration)}`);
    return () => {
      timeline.kill();
    };
  }, [peek]);

  if (peek === null) {
    return null;
  }
  return (
    <div
      ref={faceRef}
      aria-hidden="true"
      data-eye-showing=""
      data-eye-edge={peek.place.edge}
      className="pointer-events-none fixed z-[44] opacity-0"
      style={{ left: peek.place.left, top: peek.place.top, width: EYE.width, height: EYE.height }}
    >
      <div className="h-full w-full" data-eye-look={peek.variant.look.id} style={variantStyle(peek.variant)}>
        <GhostSheet version="peek" className="block h-full w-full" look={peek.variant.look} mirror={peek.variant.mirror} />
      </div>
    </div>
  );
}
