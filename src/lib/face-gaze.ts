// src/lib/face-gaze.ts
// Where the points of light over the ghost's eye holes look. On a laptop they follow the cursor: the farther it is, the
// further they turn, up to the edge of their room inside the holes. On a touch screen they drift on their own to a new
// place every second or two. Everything here is in the sheet picture's own pixels (the original's, as the holes were
// measured: `GHOST_SHEET` in src/lib/ghost-images.ts), so it holds for the peek and the full-length ghost alike, at any
// size. Pure parts, tested; the drawing and the movement are in `src/features/dread/GhostSheet.tsx`.
import { GHOST_SHEET } from '@/lib/ghost-images';

/** The two points of light at rest: the holes' centres. */
export const EYES_AT = GHOST_SHEET.holes.map(hole => ({ x: hole.x, y: hole.y }));

/** Between the two eyes: the gaze turns toward the cursor from here. */
export const EYES_MIDDLE = {
  x: (GHOST_SHEET.holes[0].x + GHOST_SHEET.holes[1].x) / 2,
  y: (GHOST_SHEET.holes[0].y + GHOST_SHEET.holes[1].y) / 2,
} as const;

/** A point of light's radius, with its faint halo (at the peek's size, about 1 and 2 px). */
export const GAZE_POINT = { r: 6, halo: 12 } as const;

/**
 * How far the points may travel from the holes' centres (an ellipse, these its semi-axes): with the halo, still inside
 * both holes, mirrored or not. The holes are taller than they are wide, so the points have more room up and down.
 */
export const GAZE_RANGE = { x: 12, y: 20 } as const;

/** A cursor this far (px) or more turns the eyes all the way. */
const FULL_TURN_AT = 320;

/** The eyes' offset for a cursor at `cursor` with the eyes at `centre` (both px). Zero when it is on the eyes. */
export function gazeOffset(cursor: { x: number; y: number }, centre: { x: number; y: number }): { x: number; y: number } {
  const dx = cursor.x - centre.x;
  const dy = cursor.y - centre.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) {
    return { x: 0, y: 0 };
  }
  const turn = Math.min(1, distance / FULL_TURN_AT);
  return { x: (dx / distance) * turn * GAZE_RANGE.x, y: (dy / distance) * turn * GAZE_RANGE.y };
}

/** A new place for the eyes to drift to on their own: anywhere in their range. `random` gives 0 to 1. */
export function driftTarget(random: () => number = Math.random): { x: number; y: number } {
  const angle = random() * Math.PI * 2;
  // The square root spreads the places evenly over the range, not bunched in its middle.
  const reach = Math.sqrt(random());
  return { x: Math.cos(angle) * reach * GAZE_RANGE.x, y: Math.sin(angle) * reach * GAZE_RANGE.y };
}

/** Seconds until the next drift: 1.2 to 2.8. */
export function driftDelay(random: () => number = Math.random): number {
  return 1.2 + random() * 1.6;
}
