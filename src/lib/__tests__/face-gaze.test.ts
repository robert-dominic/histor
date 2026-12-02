// src/lib/__tests__/face-gaze.test.ts
// The ghost's eyes: points of light over the sheet picture's two eye holes (measured on the picture), turning toward
// the cursor and drifting on touch, and never, halo and all, leaving the holes.
import { describe, expect, test } from 'vitest';
import { EYES_AT, EYES_MIDDLE, GAZE_POINT, GAZE_RANGE, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';
import { GHOST_SHEET } from '@/lib/ghost-images';
import { eyesInHoles } from '@/test/ghost-holes';

describe('the ghost\'s eyes', () => {
  test('they look toward the cursor, and never further than their range', () => {
    const centre = { x: 500, y: 500 };
    expect(gazeOffset({ x: 900, y: 500 }, centre).x).toBeCloseTo(GAZE_RANGE.x);
    expect(gazeOffset({ x: 100, y: 500 }, centre).x).toBeCloseTo(-GAZE_RANGE.x);
    expect(gazeOffset({ x: 500, y: 900 }, centre).y).toBeCloseTo(GAZE_RANGE.y);
    const far = gazeOffset({ x: 5000, y: 5000 }, centre);
    expect((far.x / GAZE_RANGE.x) ** 2 + (far.y / GAZE_RANGE.y) ** 2).toBeCloseTo(1);
  });

  test('a near cursor turns them a little; one on the eyes turns them not at all', () => {
    const centre = { x: 500, y: 500 };
    expect(gazeOffset({ x: 560, y: 500 }, centre).x).toBeGreaterThan(0);
    expect(gazeOffset({ x: 560, y: 500 }, centre).x).toBeLessThan(GAZE_RANGE.x);
    expect(gazeOffset(centre, centre)).toEqual({ x: 0, y: 0 });
  });

  test('at the edge of their range, in every direction and mirrored, the points stay inside the holes', () => {
    for (let step = 0; step < 144; step += 1) {
      const angle = (2 * Math.PI * step) / 144;
      const edge = { x: Math.cos(angle) * GAZE_RANGE.x, y: Math.sin(angle) * GAZE_RANGE.y };
      expect(eyesInHoles(edge), `at ${step * 2.5} degrees`).toBe(true);
      expect(eyesInHoles({ x: -edge.x, y: edge.y }), `mirrored, at ${step * 2.5} degrees`).toBe(true);
    }
    // At rest too; and a range much wider would not fit.
    expect(eyesInHoles({ x: 0, y: 0 })).toBe(true);
    expect(eyesInHoles({ x: GAZE_RANGE.x * 1.6, y: 0 })).toBe(false);
  });

  test('on touch they drift inside their range, every second or two', () => {
    for (const random of [() => 0, () => 0.25, () => 0.5, () => 0.999]) {
      const to = driftTarget(random);
      expect((to.x / GAZE_RANGE.x) ** 2 + (to.y / GAZE_RANGE.y) ** 2).toBeLessThanOrEqual(1 + 1e-9);
      expect(eyesInHoles(to)).toBe(true);
      expect(driftDelay(random)).toBeGreaterThanOrEqual(1.2);
      expect(driftDelay(random)).toBeLessThanOrEqual(2.8);
    }
    for (let i = 0; i < 300; i += 1) {
      expect(eyesInHoles(driftTarget())).toBe(true);
    }
  });

  test('the points rest at the holes\' centres, side by side near the top of both pictures', () => {
    expect(EYES_AT).toEqual(GHOST_SHEET.holes.map(hole => ({ x: hole.x, y: hole.y })));
    expect(EYES_AT[0].x).toBeLessThan(EYES_AT[1].x);
    expect(EYES_MIDDLE.x).toBeCloseTo((EYES_AT[0].x + EYES_AT[1].x) / 2);
    for (const version of ['peek', 'full'] as const) {
      const { crop } = GHOST_SHEET[version];
      for (const eye of EYES_AT) {
        expect(eye.x).toBeGreaterThan(crop.x);
        expect(eye.x).toBeLessThan(crop.x + crop.width);
        expect(eye.y - crop.y).toBeGreaterThan(0);
        expect(eye.y - crop.y).toBeLessThan(crop.height / 2);
      }
    }
  });

  test('a point of light is tiny: much smaller than its hole', () => {
    for (const hole of GHOST_SHEET.holes) {
      expect(GAZE_POINT.halo).toBeLessThan(hole.rx / 2);
      expect(GAZE_POINT.r).toBeLessThan(GAZE_POINT.halo);
    }
  });
});
