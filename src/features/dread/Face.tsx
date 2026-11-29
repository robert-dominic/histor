// src/features/dread/Face.tsx
// The face in the dark (run C, 7): the carved face picture (`src/costume/textures/face.webp`), shown whole and clear
// (its stem, its colour and its mouth all visible), with its eye holes and its mouth glowing faintly from inside, and in
// the two eye holes two glowing eyes that come alive. On a laptop they slowly follow the
// cursor; on a touch screen they drift on their own; under reduced motion they stay still. Nothing else moves. The eyes
// are one group (`[data-face="eyes"]`, which can close to a slit) holding the moving glows (`[data-face="gaze"]`).
// About 120px tall where it appears in the app; the jump scare draws it at about 30% of the screen's height.
// Decorative: hidden from screen readers.
import { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';
import faceImage from '@/costume/textures/face.webp';
import { FACE_EYES, FACE_MOUTH, FACE_VIEW, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';
import { MOTION_QUERIES, tween } from '@/lib/motion';

export default function Face({ className = '', mirror = false }: { className?: string; mirror?: boolean }) {
  const id = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const gaze = svg?.querySelector('[data-face="gaze"]');
    if (svg == null || gaze == null || typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      return;
    }
    // A mouse: follow it, slowly. Anything else (touch): drift.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const moveX = gsap.quickTo(gaze, 'x', tween('face.follow'));
      const moveY = gsap.quickTo(gaze, 'y', tween('face.follow'));
      const follow = (event: PointerEvent) => {
        const box = svg.getBoundingClientRect();
        const offset = gazeOffset({ x: event.clientX, y: event.clientY }, { x: box.left + box.width / 2, y: box.top + box.height * (FACE_EYES[0].y / FACE_VIEW.height) });
        moveX(mirror ? -offset.x : offset.x);
        moveY(offset.y);
      };
      window.addEventListener('pointermove', follow, { passive: true });
      return () => {
        window.removeEventListener('pointermove', follow);
        gsap.killTweensOf(gaze);
      };
    }
    let call: gsap.core.Tween | null = null;
    const drift = () => {
      const to = driftTarget();
      gsap.to(gaze, { x: to.x, y: to.y, ...tween('face.drift') });
      call = gsap.delayedCall(driftDelay(), drift);
    };
    drift();
    return () => {
      call?.kill();
      gsap.killTweensOf(gaze);
    };
  }, [mirror]);

  return (
    <svg ref={svgRef} aria-hidden="true" viewBox={`0 0 ${FACE_VIEW.width} ${FACE_VIEW.height}`} className={className} data-face="svg">
      <defs>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a8c3d3" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#a8c3d3" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#a8c3d3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`mouth-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c49a5a" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#c49a5a" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#c49a5a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* The picture, whole and clear. */}
      <image href={faceImage} width={FACE_VIEW.width} height={FACE_VIEW.height} />
      {/* The mouth glows faintly from inside. */}
      <ellipse data-face="mouth" cx={FACE_MOUTH.x} cy={FACE_MOUTH.y} rx={FACE_MOUTH.rx} ry={FACE_MOUTH.ry} fill={`url(#mouth-${id})`} opacity="0.7" />
      {/* The eyes: one faint glow inside each hole. They close about their own line. */}
      <g data-face="eyes">
        <g data-face="gaze" opacity="0.85">
          {FACE_EYES.map(eye => (
            <g key={eye.x}>
              <circle cx={eye.x} cy={eye.y} r="3.4" fill={`url(#glow-${id})`} />
              <circle cx={eye.x} cy={eye.y} r="0.7" fill="#e6e1d3" opacity="0.85" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
