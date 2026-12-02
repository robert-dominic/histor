// src/test/ghost-holes.ts
// For the ghost's tests: whether its points of light sit inside the sheet's eye holes (the ellipses measured on the
// picture, tilt and all: GHOST_SHEET.holes), halo included.
import { GAZE_POINT } from '@/lib/face-gaze';
import { GHOST_SHEET, type SheetHole } from '@/lib/ghost-images';

/** True when a disc of `radius` around `point` lies wholly inside `hole`: tested at 48 points round its edge. */
export function discInHole(point: { x: number; y: number }, radius: number, hole: SheetHole): boolean {
  const tilt = (hole.tilt * Math.PI) / 180;
  for (let step = 0; step < 48; step += 1) {
    const angle = (2 * Math.PI * step) / 48;
    const dx = point.x + Math.cos(angle) * radius - hole.x;
    const dy = point.y + Math.sin(angle) * radius - hole.y;
    // Into the hole's own frame (its tilt undone).
    const across = dx * Math.cos(tilt) + dy * Math.sin(tilt);
    const down = -dx * Math.sin(tilt) + dy * Math.cos(tilt);
    if ((across / hole.rx) ** 2 + (down / hole.ry) ** 2 > 1) {
      return false;
    }
  }
  return true;
}

/** True when both points of light, moved by `gaze` (the picture's pixels), sit wholly inside their holes. */
export function eyesInHoles(gaze: { x: number; y: number }): boolean {
  return GHOST_SHEET.holes.every(hole => discInHole({ x: hole.x + gaze.x, y: hole.y + gaze.y }, GAZE_POINT.halo, hole));
}
