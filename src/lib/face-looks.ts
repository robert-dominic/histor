// src/lib/face-looks.ts
// The face's looks: each appearance (and each hanging face of the legend swarm) picks one at random. Some ghostly (pale,
// faint, semi-transparent), some tinted (sickly green, dim rust, cold blue), some clearly visible, but never at full
// strength, so it is noticed without taking the spotlight from the content. Size, tilt and a mirror vary too.
// The tint is a CSS filter on the picture, static. Pure, tested.

export interface FaceLook {
  id: string;
  kind: 'ghost' | 'tinted' | 'clear';
  /** Opacity at its fullest. */
  opacity: number;
  /** A CSS filter (colours the picture); empty for none. */
  filter: string;
}

export const FACE_LOOKS: readonly FaceLook[] = [
  { id: 'ghost-pale', kind: 'ghost', opacity: 0.4, filter: 'grayscale(1) brightness(1.15)' },
  { id: 'ghost-faint', kind: 'ghost', opacity: 0.28, filter: 'grayscale(0.7)' },
  { id: 'sickly-green', kind: 'tinted', opacity: 0.7, filter: 'sepia(1) hue-rotate(50deg) saturate(1.6) brightness(0.85)' },
  { id: 'dim-rust', kind: 'tinted', opacity: 0.7, filter: 'sepia(1) hue-rotate(-20deg) saturate(1.4) brightness(0.7)' },
  { id: 'cold-blue', kind: 'tinted', opacity: 0.7, filter: 'sepia(1) hue-rotate(170deg) saturate(1.4) brightness(0.9)' },
  { id: 'clear', kind: 'clear', opacity: 0.85, filter: '' },
];

/** The looks the swarm draws from (tinted only). */
export const SWARM_LOOKS: readonly FaceLook[] = FACE_LOOKS.filter(look => look.kind === 'tinted');

export interface FaceVariant {
  look: FaceLook;
  /** Size factor, tilt in degrees, and whether it is mirrored. */
  scale: number;
  tilt: number;
  mirror: boolean;
}

export const FACE_VARIANT = { scale: [0.8, 1.15], tilt: [-14, 14] } as const;

const between = (range: readonly [number, number] | readonly number[], random: () => number) => range[0] + random() * (range[1] - range[0]);

export function pickFaceVariant(random: () => number = Math.random, looks: readonly FaceLook[] = FACE_LOOKS): FaceVariant {
  return {
    look: looks[Math.min(looks.length - 1, Math.floor(random() * looks.length))],
    scale: between(FACE_VARIANT.scale, random),
    tilt: between(FACE_VARIANT.tilt, random),
    mirror: random() < 0.5,
  };
}

/** The inline style for a face with this variant (the picture's own box; opacity is animated on its holder). */
export function variantStyle(variant: FaceVariant): { transform: string; filter?: string } {
  const flip = variant.mirror ? -1 : 1;
  return {
    transform: `rotate(${variant.tilt.toFixed(1)}deg) scale(${(variant.scale * flip).toFixed(3)}, ${variant.scale.toFixed(3)})`,
    ...(variant.look.filter === '' ? {} : { filter: variant.look.filter }),
  };
}

/** The legend swarm: 6 to 10 faces hanging from the top of the screen on threads. */
export const SWARM = { count: [6, 10], height: [64, 150], thread: [30, 260], tilt: 8, stagger: 0.22, swayDegrees: [2, 4] } as const;

export interface SwarmItem {
  /** Where it hangs across the screen (0 to 1), the thread's length and the face's height (px). */
  at: number;
  thread: number;
  height: number;
  variant: FaceVariant;
  sway: number;
}

export function swarmLayout(random: () => number = Math.random): SwarmItem[] {
  const count = SWARM.count[0] + Math.min(SWARM.count[1] - SWARM.count[0], Math.floor(random() * (SWARM.count[1] - SWARM.count[0] + 1)));
  return Array.from({ length: count }, (_, index) => {
    const variant = pickFaceVariant(random, SWARM_LOOKS);
    return {
      // One slot each across the width, with a little jitter, so they spread without piling up.
      at: (index + 0.15 + random() * 0.7) / count,
      thread: between(SWARM.thread, random),
      height: between(SWARM.height, random),
      variant: { ...variant, scale: 1, tilt: (random() * 2 - 1) * SWARM.tilt },
      sway: between(SWARM.swayDegrees, random),
    };
  });
}
