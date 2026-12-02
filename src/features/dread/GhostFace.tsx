// src/features/dread/GhostFace.tsx
// The ghost: an old sheet of cloth draped over a head, drawn in code (no picture). A rounded dome on top falls into a
// ragged hem of seven uneven tatters; three soft fold shadows and the fall of the cloth under the head cross it. It is
// an aged, pale bone (the look's tone, `src/lib/face-looks.ts`), cold grey in the folds, never white and never
// bright, and its edges fade a little translucent. Two hollow sockets, cut unevenly by hand, are near black; in each a
// tiny pale point of light (`[data-face="gaze"]`) looks about. On a laptop the points follow the cursor within their
// sockets; on a touch screen they drift on their own; under reduced motion they stay still. Given `gaze`, they hold
// that place instead. No mouth, except the small dark "o" the jump scare opens (`mouth`).
// Everything that moves is a transform or an opacity. Decorative: hidden from screen readers.
import { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';
import { FACE_EYES, FACE_MOUTH, FACE_SOCKETS, FACE_VIEW, GAZE_POINT, clampGaze, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';
import { GHOST_TONE, type FaceLook } from '@/lib/face-looks';
import { MOTION_QUERIES, tween } from '@/lib/motion';

/** The sheet's outline: the dome, the sides tucking in a little under the head, then falling to a ragged hem. */
const SHEET =
  'M30.2 4.2C38.6 3.6 46.2 8.6 49.6 17.4C51.6 22.6 51.8 28.4 51.2 33.6C50.6 39.8 49.2 45.2 49.4 50.6' +
  'C49.8 58.2 53.4 66.8 56.2 74.6C57.6 78.8 58.2 82.6 57.8 86.2' +
  // The hem, from right to left: seven tatters, none alike.
  'Q57.2 91.4 55.4 95.8Q53.6 90.4 51.4 87.4Q49.8 93.6 47.4 98.8Q45.4 92.2 43.2 88.8Q41.2 91.6 38.8 93' +
  'Q36.8 89.2 34.6 86.4Q32.2 92.6 29.2 97Q27.4 92 25 89.2Q22.6 92.4 20 94.4Q18 89 15.6 85.8' +
  'Q12.8 92.8 10.4 98.6Q9 93.2 7.2 88.6Q5.8 90.4 4.2 91.2' +
  'C3.4 84.6 5.6 75.4 8.4 67C10.6 60.4 11.8 55 11.6 50.4C11.4 45 9.8 39.8 9.6 33.8' +
  'C9.4 26.4 11.2 18.4 16.2 12C19.8 7.4 24.6 4.6 30.2 4.2Z';

/** The fold shadows, as thin tapering slivers of the shade, and how strongly each shows. */
const FOLDS: readonly { d: string; opacity: number }[] = [
  // Down from under the right socket to the longest tatter.
  { d: 'M40.6 45.6C43.8 58.4 46.6 74.2 47.4 97.6C44.2 80.6 41.2 62.2 40.6 45.6Z', opacity: 0.42 },
  // Down the left side.
  { d: 'M18.2 49.4C16.6 63 13.6 80.4 10.8 97.6C15.6 81.6 18.8 65.4 18.2 49.4Z', opacity: 0.38 },
  // A faint one down the middle.
  { d: 'M30.8 56.6C30 70.2 30.8 82.8 29.6 95.6C32.2 83.2 32.4 69.4 30.8 56.6Z', opacity: 0.22 },
  // Where the cloth falls away from the chin.
  { d: 'M14.2 50.6C21.6 55.4 39.8 55.6 47.2 50.2C40.6 53 22 53.6 14.2 50.6Z', opacity: 0.3 },
];

/** The two sockets: holes cut by hand, not quite round and not quite alike (their centres are FACE_SOCKETS). */
const SOCKETS = [
  'M18 33.2C18.2 29.6 21 28.6 23.2 28.9C26 29.3 27.1 31.8 26.9 34.6C26.7 37.8 24.6 39.7 22 39.5C19.2 39.2 17.8 36.4 18 33.2Z',
  'M34.4 32.6C34.8 29.4 37 28.3 39.2 28.7C41.6 29.2 42.4 31.6 42 34.3C41.6 37.2 39.6 38.5 37.6 38.2C35.4 37.9 34.1 35.6 34.4 32.6Z',
] as const;

export interface GhostFaceProps {
  className?: string;
  /** The look it is drawn in (its tone); the plain bone ghost without one. */
  look?: FaceLook;
  /** Drawn mirrored by its holder: the points of light then turn the other way to keep looking at the cursor. */
  mirror?: boolean;
  /** Where the points of light look, in drawing units from the sockets' centres (clamped to the sockets). Held still. */
  gaze?: { x: number; y: number };
  /** The small dark "o" (the jump scare only). */
  mouth?: boolean;
}

export default function GhostFace({ className = '', look, mirror = false, gaze, mouth = false }: GhostFaceProps) {
  const id = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const tone = look?.tone ?? GHOST_TONE;
  const heldX = gaze?.x;
  const heldY = gaze?.y;

  useEffect(() => {
    const svg = svgRef.current;
    const points = svg?.querySelector('[data-face="gaze"]');
    if (svg == null || points == null) {
      return;
    }
    // A place to hold: set once, nothing follows.
    if (heldX !== undefined && heldY !== undefined) {
      const held = clampGaze({ x: heldX, y: heldY });
      gsap.set(points, { x: mirror ? -held.x : held.x, y: held.y });
      return;
    }
    if (typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    // A mouse: follow it, slowly. Anything else (touch): drift.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const moveX = gsap.quickTo(points, 'x', tween('face.follow'));
      const moveY = gsap.quickTo(points, 'y', tween('face.follow'));
      const follow = (event: PointerEvent) => {
        const box = svg.getBoundingClientRect();
        const offset = gazeOffset({ x: event.clientX, y: event.clientY }, { x: box.left + box.width / 2, y: box.top + box.height * (FACE_EYES[0].y / FACE_VIEW.height) });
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
  }, [mirror, heldX, heldY]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${FACE_VIEW.width} ${FACE_VIEW.height}`}
      className={className}
      data-face="svg"
      data-ghost-look={look?.id ?? 'plain'}
    >
      <defs>
        {/* The edges, the hem most of all, fade a little translucent. */}
        <radialGradient id={`fade-${id}`} cx="0.5" cy="0.4" r="0.62">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.68" stopColor="#fff" />
          <stop offset="1" stopColor="#9a9a9a" />
        </radialGradient>
        <mask id={`edge-${id}`} maskContentUnits="userSpaceOnUse">
          <rect width={FACE_VIEW.width} height={FACE_VIEW.height} fill={`url(#fade-${id})`} />
        </mask>
        {/* The cold grey gathers away from the dome. */}
        <radialGradient id={`shade-${id}`} cx="0.44" cy="0.22" r="0.82">
          <stop offset="0" stopColor={tone.shade} stopOpacity="0" />
          <stop offset="0.5" stopColor={tone.shade} stopOpacity="0.18" />
          <stop offset="1" stopColor={tone.shade} stopOpacity="0.62" />
        </radialGradient>
      </defs>
      <g mask={`url(#edge-${id})`} data-face="sheet">
        <path d={SHEET} fill={tone.cloth} />
        <path d={SHEET} fill={`url(#shade-${id})`} />
        {/* A dull sheen on the dome, where the cloth is stretched over the head. */}
        <ellipse cx="27.4" cy="14.6" rx="9.6" ry="5.8" transform="rotate(-14 27.4 14.6)" fill={tone.light} opacity="0.2" />
        {FOLDS.map(fold => (
          <path key={fold.d} d={fold.d} fill={tone.shade} opacity={fold.opacity} />
        ))}
        {/* A soft hollow around each hole, where the cut edge sinks in. */}
        {SOCKETS.map((socket, index) => (
          <path
            key={socket}
            d={socket}
            fill={tone.shade}
            opacity="0.55"
            transform={`translate(${FACE_SOCKETS[index].x} ${FACE_SOCKETS[index].y}) scale(1.28) translate(${-FACE_SOCKETS[index].x} ${-FACE_SOCKETS[index].y})`}
          />
        ))}
      </g>
      {/* The sockets, hollow and dark, with a point of light deep in each. */}
      <g data-face="eyes">
        {SOCKETS.map(socket => (
          <path key={socket} d={socket} fill={tone.socket} data-face="socket" />
        ))}
        <g data-face="gaze">
          {FACE_EYES.map(eye => (
            <g key={eye.x}>
              <circle cx={eye.x} cy={eye.y} r={GAZE_POINT.halo} fill={tone.light} opacity="0.16" />
              <circle cx={eye.x} cy={eye.y} r={GAZE_POINT.r} fill={tone.light} opacity="0.9" data-face="point" />
            </g>
          ))}
        </g>
      </g>
      {mouth && (
        <g data-face="mouth">
          <ellipse cx={FACE_MOUTH.x} cy={FACE_MOUTH.y} rx={FACE_MOUTH.rx} ry={FACE_MOUTH.ry} transform={`rotate(-6 ${FACE_MOUTH.x} ${FACE_MOUTH.y})`} fill={tone.socket} />
        </g>
      )}
    </svg>
  );
}
