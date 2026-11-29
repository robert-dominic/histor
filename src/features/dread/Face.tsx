// src/features/dread/Face.tsx
// The face in the dark (run C, 7): the carved face picture (`src/costume/textures/face.webp`), kept very dark so it is
// barely there, and in its two eye holes two faint glowing eyes that come alive. On a laptop they slowly follow the
// cursor; on a touch screen they drift on their own; under reduced motion they stay still. Nothing else moves. The eyes
// are one group (`[data-face="eyes"]`, which can close to a slit) holding the moving glows (`[data-face="gaze"]`).
// About 120px tall where it appears in the app; the jump scare draws it at about 30% of the screen's height.
// Decorative: hidden from screen readers.
import { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';
import faceImage from '@/costume/textures/face.webp';
import { FACE_EYES, FACE_VIEW, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';
import { MOTION_QUERIES } from '@/lib/motion';

export default function Face({ className = '' }: { className?: string }) {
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
      const moveX = gsap.quickTo(gaze, 'x', { duration: 0.9, ease: 'power3.out' });
      const moveY = gsap.quickTo(gaze, 'y', { duration: 0.9, ease: 'power3.out' });
      const follow = (event: PointerEvent) => {
        const box = svg.getBoundingClientRect();
        const offset = gazeOffset({ x: event.clientX, y: event.clientY }, { x: box.left + box.width / 2, y: box.top + box.height * (FACE_EYES[0].y / FACE_VIEW.height) });
        moveX(offset.x);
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
      gsap.to(gaze, { x: to.x, y: to.y, duration: 1.4, ease: 'sine.inOut' });
      call = gsap.delayedCall(driftDelay(), drift);
    };
    drift();
    return () => {
      call?.kill();
      gsap.killTweensOf(gaze);
    };
  }, []);

  return (
    <svg ref={svgRef} aria-hidden="true" viewBox={`0 0 ${FACE_VIEW.width} ${FACE_VIEW.height}`} className={className} data-face="svg">
      <defs>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a8c3d3" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#a8c3d3" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#a8c3d3" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* The picture, kept very dark: barely there. */}
      <image href={faceImage} width={FACE_VIEW.width} height={FACE_VIEW.height} style={{ filter: 'brightness(0.17) contrast(1.15)' }} />
      {/* The eyes: one faint glow inside each hole. They close about their own line. */}
      <g data-face="eyes">
        <g data-face="gaze" opacity="0.7">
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
