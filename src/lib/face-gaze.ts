// src/lib/face-gaze.ts
// Where the two faint eyes inside the face's eye holes look (run C, 7). On a laptop they follow the cursor: the
// farther it is, the further the eyes turn, up to the edge of the holes. On a touch screen they drift on their own to
// a new place every second or two. Pure parts, tested; the movement is in `Face.tsx`.

/** The face's drawing is 61 by 100 units (the picture's own proportions, 550 by 900). */
export const FACE_VIEW = { width: 61, height: 100 } as const;

/** The two eye holes' centres in the drawing, where the glow sits at rest. */
export const FACE_EYES = [
  { x: 22, y: 41.5 },
  { x: 36, y: 41.5 },
] as const;

/** The mouth's centre and size in the drawing: it glows faintly from inside. */
export const FACE_MOUTH = { x: 27.7, y: 66, rx: 3.6, ry: 10 } as const;

/** How far the glows may travel from the middle of their holes (drawing units), so they stay inside. */
export const GAZE_RANGE = { x: 1.6, y: 1.2 } as const;

/** A cursor this far (px) or more turns the eyes all the way. */
const FULL_TURN_AT = 320;

/** The eyes' offset for a cursor at `cursor` with the face's centre at `centre` (both px). Zero when it is on the face. */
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

/** A new place for the eyes to drift to on their own: anywhere in the holes' range. `random` gives 0 to 1. */
export function driftTarget(random: () => number = Math.random): { x: number; y: number } {
  return { x: (random() * 2 - 1) * GAZE_RANGE.x, y: (random() * 2 - 1) * GAZE_RANGE.y };
}

/** Seconds until the next drift: 1.2 to 2.8. */
export function driftDelay(random: () => number = Math.random): number {
  return 1.2 + random() * 1.6;
}
