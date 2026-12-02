// src/pages/NotFound.tsx
// Shown for any address that is not a page of the app. A case card on the dark page, stamped CASE No. 404, with one
// stamp button back to the archive. The ghost (GhostSheet, the grey sheet's head and shoulders) peeks in once from an
// edge, with the eye sound (never under reduced motion).
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';
import GhostSheet from '@/features/dread/GhostSheet';
import LandingHeader from '@/features/landing/LandingHeader';
import { pickFaceVariant, variantStyle, type FaceVariant } from '@/lib/face-looks';
import { EYE, eyePlacement, slideFrom, type EyePlacement } from '@/lib/eye-watch';
import { preloadGhostPeek } from '@/lib/ghost-preload';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';

/** How long the ghost waits before it peeks in (ms). */
export const PEEK_AFTER = 1800;

export default function NotFound() {
  const navigate = useNavigate();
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

  return (
    <>
      <LandingHeader docked plain />
      <main data-page="case" aria-labelledby="not-found-title" className="relative grid min-h-svh place-items-center bg-night px-4 pt-28 pb-16 text-night-ink">
        <CaseCard caseNumber="CASE No. 404" wrapClassName="max-w-xl" className="flex flex-col items-start gap-5 text-ink">
          <h1 id="not-found-title" className="font-legend text-[clamp(2.25rem,1.8rem+2.4vw,3.25rem)] leading-none">
            Nothing on record.
          </h1>
          <p className="font-record text-[1.1875rem] leading-[1.6] text-ink">
            We searched the archive: no file, no witness, no trace of this page. Perhaps it never existed. Perhaps it was never meant to be found.
          </p>
          <StampButton onPress={() => navigate('/')} className="mt-2 self-center sm:self-start">
            RETURN TO THE ARCHIVE
          </StampButton>
        </CaseCard>
      </main>
      {peek !== null && (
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
      )}
    </>
  );
}
