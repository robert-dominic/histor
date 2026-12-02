// src/features/dread/GhostSheet.tsx
// The ghost: a real picture of an old, tattered sheet with two dark eye holes (by Wolfgang Eckert, Pixabay; credited on
// /credits), always shown in grey, so its brown stains read as old dirt (`npm run costume:import` greys it;
// src/lib/ghost-images.ts). Two versions: `peek`, its head and shoulders fading away below, for peeking in at the
// edges; and `full`, the whole sheet, for the jump scare's swarm. Over each eye hole lies a tiny, faint, pale point of
// light (`[data-ghost="gaze"]`): on a laptop the points follow the cursor, never leaving the holes; on a touch screen
// they drift on their own; under reduced motion they stay still. Its look (src/lib/face-looks.ts) is a faint cold
// tint multiplied over the grey picture, or none: a still layer of paint, never a CSS filter. Its holder sets the
// look's opacity. Everything that moves is a transform or an opacity. Decorative: hidden from screen readers.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { EYES_AT, EYES_MIDDLE, GAZE_POINT, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';
import type { FaceLook } from '@/lib/face-looks';
import { GHOST_SHEET, type SheetVersion } from '@/lib/ghost-images';
import { MOTION_QUERIES, tween } from '@/lib/motion';

/** The points of light: pale and a little cold, never white. */
const LIGHT = '#e4e8e6';

export interface GhostSheetProps {
  /** `peek` (head and shoulders) or `full` (the whole sheet). */
  version: SheetVersion;
  className?: string;
  /** The look it is shown in; the sheet's own grey without one. */
  look?: FaceLook;
  /** Shown mirrored by its holder: the points of light then turn the other way to keep looking at the cursor. */
  mirror?: boolean;
}

export default function GhostSheet({ version, className = '', look, mirror = false }: GhostSheetProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { src, crop } = GHOST_SHEET[version];

  useEffect(() => {
    const root = rootRef.current;
    const points = root?.querySelector('[data-ghost="gaze"]');
    if (root == null || points == null) {
      return;
    }
    if (typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    // A mouse: follow it, slowly. Anything else (touch): drift.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const moveX = gsap.quickTo(points, 'x', tween('face.follow'));
      const moveY = gsap.quickTo(points, 'y', tween('face.follow'));
      const across = (EYES_MIDDLE.x - crop.x) / crop.width;
      const down = (EYES_MIDDLE.y - crop.y) / crop.height;
      const follow = (event: PointerEvent) => {
        const box = root.getBoundingClientRect();
        const eyes = { x: box.left + box.width * (mirror ? 1 - across : across), y: box.top + box.height * down };
        const offset = gazeOffset({ x: event.clientX, y: event.clientY }, eyes);
        moveX(mirror ? -offset.x : offset.x);
        moveY(offset.y);
      };
      window.addEventListener('pointermove', follow, { passive: true });
      return () => {
        window.removeEventListener('pointermove', follow);
        gsap.killTweensOf(points);
      };
    }
    let call: gsap.core.Tween | null = null;
    const drift = () => {
      const to = driftTarget();
      gsap.to(points, { x: to.x, y: to.y, ...tween('face.drift') });
      call = gsap.delayedCall(driftDelay(), drift);
    };
    drift();
    return () => {
      call?.kill();
      gsap.killTweensOf(points);
    };
  }, [mirror, crop]);

  // The picture, the look's tint cut to the sheet's own shape, and the points of light drawn in the picture's own
  // pixels (the viewBox is the crop), so they sit over the holes at any size.
  const mask = `url("${src}")`;
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-ghost="sheet"
      data-ghost-version={version}
      data-ghost-look={look?.id ?? 'plain'}
      className={`relative isolate ${className}`}
      style={{ aspectRatio: `${crop.width} / ${crop.height}` }}
    >
      <img data-ghost="picture" src={src} alt="" draggable={false} decoding="async" className="absolute inset-0 block h-full w-full select-none" />
      {look?.tint != null && (
        <div
          data-ghost="tint"
          className="absolute inset-0 mix-blend-multiply"
          style={{
            backgroundColor: look.tint,
            WebkitMaskImage: mask,
            maskImage: mask,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }}
        />
      )}
      <svg aria-hidden="true" focusable="false" viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} className="absolute inset-0 block h-full w-full">
        <g data-ghost="gaze">
          {EYES_AT.map(eye => (
            <g key={eye.x}>
              <circle cx={eye.x} cy={eye.y} r={GAZE_POINT.halo} fill={LIGHT} opacity="0.16" />
              <circle data-ghost="point" cx={eye.x} cy={eye.y} r={GAZE_POINT.r} fill={LIGHT} opacity="0.8" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
