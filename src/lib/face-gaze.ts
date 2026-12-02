// src/lib/face-gaze.ts
// The ghost's geometry, and where the points of light in its eye sockets look. On a laptop they follow the cursor:
// the farther it is, the further they turn, up to the edge of their room inside the sockets. On a touch screen they
// drift on their own to a new place every second or two. Pure parts, tested; the drawing and the movement are in
// `src/features/dread/GhostFace.tsx`.

/** The ghost's drawing is 61 by 100 units: a sheet over a head, a little taller than a face, ragged at the hem. */
export const FACE_VIEW = { width: 61, height: 100 } as const;

/**
 * The two eye sockets, holes cut by hand in the sheet: their centres (where the points of light rest) and their inner
 * half-sizes (the room a point of light has before it reaches the hole's edge). Uneven on purpose: the left is a little
 * larger and lower than the right.
 */
export const FACE_SOCKETS = [
  { x: 22.45, y: 34.1, rx: 4.3, ry: 5.3 },
  { x: 38.25, y: 33.4, rx: 3.9, ry: 4.9 },
] as const;

/** The two points of light at rest: the sockets' centres. */
export const FACE_EYES = FACE_SOCKETS.map(socket => ({ x: socket.x, y: socket.y }));

/** The small dark "o" that opens only in the jump scare: its centre and size. */
export const FACE_MOUTH = { x: 30.6, y: 47.2, rx: 2.1, ry: 2.7 } as const;

/** A point of light's radius, with its faint halo. */
export const GAZE_POINT = { r: 0.8, halo: 1.7 } as const;

/** How far the points of light may travel from the middle of their sockets (drawing units), so they stay inside. */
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

/** A new place for the eyes to drift to on their own: anywhere in the sockets' range. `random` gives 0 to 1. */
export function driftTarget(random: () => number = Math.random): { x: number; y: number } {
  return { x: (random() * 2 - 1) * GAZE_RANGE.x, y: (random() * 2 - 1) * GAZE_RANGE.y };
}

/** Seconds until the next drift: 1.2 to 2.8. */
export function driftDelay(random: () => number = Math.random): number {
  return 1.2 + random() * 1.6;
}

/** Clamps an eye position (drawing units from the sockets' centres) to the range the points of light may travel. */
export function clampGaze(gaze: { x: number; y: number }): { x: number; y: number } {
  const clamp = (value: number, range: number) => Math.min(range, Math.max(-range, value));
  return { x: clamp(gaze.x, GAZE_RANGE.x), y: clamp(gaze.y, GAZE_RANGE.y) };
}
