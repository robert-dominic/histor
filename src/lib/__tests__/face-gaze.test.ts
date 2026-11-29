import { describe, expect, test } from 'vitest';
import { FACE_EYES, FACE_VIEW, GAZE_RANGE, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';

describe('the face\'s eyes', () => {
  test('they look toward the cursor, and never past the holes', () => {
    const centre = { x: 500, y: 500 };
    expect(gazeOffset({ x: 900, y: 500 }, centre).x).toBeCloseTo(GAZE_RANGE.x);
    expect(gazeOffset({ x: 100, y: 500 }, centre).x).toBeCloseTo(-GAZE_RANGE.x);
    expect(gazeOffset({ x: 500, y: 900 }, centre).y).toBeCloseTo(GAZE_RANGE.y);
    const far = gazeOffset({ x: 5000, y: 5000 }, centre);
    expect(Math.abs(far.x)).toBeLessThanOrEqual(GAZE_RANGE.x);
    expect(Math.abs(far.y)).toBeLessThanOrEqual(GAZE_RANGE.y);
  });

  test('a near cursor turns them a little; one on the face turns them not at all', () => {
    const centre = { x: 500, y: 500 };
    expect(gazeOffset({ x: 560, y: 500 }, centre).x).toBeGreaterThan(0);
    expect(gazeOffset({ x: 560, y: 500 }, centre).x).toBeLessThan(GAZE_RANGE.x);
    expect(gazeOffset(centre, centre)).toEqual({ x: 0, y: 0 });
  });

  test('on touch they drift inside the holes, every second or two', () => {
    for (const random of [() => 0, () => 0.5, () => 1]) {
      const to = driftTarget(random);
      expect(Math.abs(to.x)).toBeLessThanOrEqual(GAZE_RANGE.x);
      expect(Math.abs(to.y)).toBeLessThanOrEqual(GAZE_RANGE.y);
      expect(driftDelay(random)).toBeGreaterThanOrEqual(1.2);
      expect(driftDelay(random)).toBeLessThanOrEqual(2.8);
    }
  });

  test('the eyes sit side by side inside the drawing', () => {
    expect(FACE_EYES[0].x).toBeLessThan(FACE_EYES[1].x);
    for (const eye of FACE_EYES) {
      expect(eye.x).toBeGreaterThan(0);
      expect(eye.x).toBeLessThan(FACE_VIEW.width);
      expect(eye.y).toBeLessThan(FACE_VIEW.height / 2);
    }
  });
});
