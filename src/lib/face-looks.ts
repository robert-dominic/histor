// src/lib/face-looks.ts
// The ghost's looks: each appearance (and each hanging ghost of the legend swarm) picks one at random. Some ghostly
// (pale, faint, semi-transparent), some tinted (a sickly green, a dim rust, a cold blue, each only a breath of colour
// in the old bone-grey sheet), one clearly visible, but never at full strength, so it is noticed without taking the
// spotlight from the content. Size, tilt and a mirror vary too.
// A look's tone is the sheet's own paint (GhostFace.tsx draws with it): no CSS filter, so nothing but transforms and
// opacity is ever worked out as it moves. Pure, tested.

/** The colours the ghost is drawn in: the cloth, its cold shadows, the sockets, and the points of light. */
export interface GhostTone {
  cloth: string;
  shade: string;
  socket: string;
  light: string;
}

export interface FaceLook {
  id: string;
  kind: 'ghost' | 'tinted' | 'clear';
  /** Opacity at its fullest. */
  opacity: number;
  /** The sheet's paint for this look. */
  tone: GhostTone;
}

/** The ghost's own colours: an aged, pale bone, cold grey in the folds, near-black sockets. */
export const GHOST_TONE: GhostTone = { cloth: '#d9d4c7', shade: '#9fa3a3', socket: '#0d0c0b', light: '#eee9db' };

export const FACE_LOOKS: readonly FaceLook[] = [
  { id: 'ghost-pale', kind: 'ghost', opacity: 0.4, tone: { ...GHOST_TONE, cloth: '#dcd9d1', shade: '#a6aaab' } },
  { id: 'ghost-faint', kind: 'ghost', opacity: 0.28, tone: { ...GHOST_TONE, cloth: '#d2cfc7', shade: '#9a9fa1' } },
  { id: 'sickly-green', kind: 'tinted', opacity: 0.7, tone: { ...GHOST_TONE, cloth: '#cdd0bd', shade: '#8f9886' } },
  { id: 'dim-rust', kind: 'tinted', opacity: 0.7, tone: { ...GHOST_TONE, cloth: '#c9bcab', shade: '#8f7f72' } },
  { id: 'cold-blue', kind: 'tinted', opacity: 0.7, tone: { ...GHOST_TONE, cloth: '#c9cfd1', shade: '#8b979d' } },
  { id: 'clear', kind: 'clear', opacity: 0.85, tone: GHOST_TONE },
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

/** The inline style for a ghost with this variant (its own box; opacity is animated on its holder). */
export function variantStyle(variant: FaceVariant): { transform: string } {
  const flip = variant.mirror ? -1 : 1;
  return {
    transform: `rotate(${variant.tilt.toFixed(1)}deg) scale(${(variant.scale * flip).toFixed(3)}, ${variant.scale.toFixed(3)})`,
  };
}

/** The legend swarm: 6 to 10 ghosts hanging from the top of the screen on threads. */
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
