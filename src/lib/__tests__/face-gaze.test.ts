import { describe, expect, test } from 'vitest';
import { FACE_EYES, FACE_MOUTH, FACE_SOCKETS, FACE_VIEW, GAZE_POINT, GAZE_RANGE, clampGaze, driftDelay, driftTarget, gazeOffset } from '@/lib/face-gaze';

describe('the ghost\'s eyes', () => {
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

  test('a point of light at its farthest, halo and all, stays inside its socket', () => {
    for (const socket of FACE_SOCKETS) {
      // The ellipse test, at the four extremes and the diagonals of the range.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        // The point's centre stays inside the socket shrunk by the halo's radius, so the whole halo stays in the hole.
        const edge = (dx * GAZE_RANGE.x) ** 2 / (socket.rx - GAZE_POINT.halo) ** 2 + (dy * GAZE_RANGE.y) ** 2 / (socket.ry - GAZE_POINT.halo) ** 2;
        expect(edge).toBeLessThanOrEqual(1);
      }
    }
  });

  test('the sockets are uneven, like holes cut by hand', () => {
    const [left, right] = FACE_SOCKETS;
    expect(left.rx).not.toBe(right.rx);
    expect(left.y).not.toBe(right.y);
    expect(FACE_EYES).toEqual(FACE_SOCKETS.map(socket => ({ x: socket.x, y: socket.y })));
  });

  test('a held eye position is clamped to the sockets', () => {
    expect(clampGaze({ x: 9, y: -9 })).toEqual({ x: GAZE_RANGE.x, y: -GAZE_RANGE.y });
    expect(clampGaze({ x: 0.5, y: 0.2 })).toEqual({ x: 0.5, y: 0.2 });
  });

  test('the "o" sits below the sockets, inside the drawing', () => {
    expect(FACE_MOUTH.y - FACE_MOUTH.ry).toBeGreaterThan(Math.max(...FACE_SOCKETS.map(socket => socket.y + socket.ry)));
    expect(FACE_MOUTH.x).toBeGreaterThan(FACE_SOCKETS[0].x);
    expect(FACE_MOUTH.x).toBeLessThan(FACE_SOCKETS[1].x);
  });
});
