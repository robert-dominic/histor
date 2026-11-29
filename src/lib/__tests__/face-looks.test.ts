import { describe, expect, test } from 'vitest';
import { FACE_LOOKS, FACE_VARIANT, SWARM_LOOKS, pickFaceVariant, variantStyle } from '@/lib/face-looks';

describe('face looks', () => {
  test('a small set: ghostly, tinted and clear, none at full opacity', () => {
    expect(new Set(FACE_LOOKS.map(look => look.kind))).toEqual(new Set(['ghost', 'tinted', 'clear']));
    expect(FACE_LOOKS.every(look => look.opacity > 0 && look.opacity < 1)).toBe(true);
    expect(SWARM_LOOKS.length).toBe(3);
  });
  test('size and tilt stay in range, the mirror goes both ways, every look can come up', () => {
    const seen = new Set<string>();
    const mirrors = new Set<boolean>();
    for (let i = 0; i < 300; i += 1) {
      const v = pickFaceVariant();
      seen.add(v.look.id);
      mirrors.add(v.mirror);
      expect(v.scale).toBeGreaterThanOrEqual(FACE_VARIANT.scale[0]);
      expect(v.scale).toBeLessThanOrEqual(FACE_VARIANT.scale[1]);
      expect(Math.abs(v.tilt)).toBeLessThanOrEqual(14);
    }
    expect(seen.size).toBe(FACE_LOOKS.length);
    expect(mirrors.size).toBe(2);
  });
  test('the style mirrors with a negative horizontal scale', () => {
    const v = { look: FACE_LOOKS[0], scale: 1, tilt: 5, mirror: true };
    expect(variantStyle(v).transform).toContain('scale(-1.000, 1.000)');
    expect(variantStyle({ ...v, look: FACE_LOOKS[5] }).filter).toBeUndefined();
  });
});

describe('the swarm layout', () => {
  test('6 to 10 faces, tinted looks, spread across the width, in range', async () => {
    const { swarmLayout, SWARM } = await import('@/lib/face-looks');
    const counts = new Set<number>();
    for (let i = 0; i < 200; i += 1) {
      const items = swarmLayout();
      counts.add(items.length);
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(10);
      expect(items.every(item => item.variant.look.kind === 'tinted' && item.at > 0 && item.at < 1)).toBe(true);
      expect(items.every(item => item.height >= SWARM.height[0] && item.height <= SWARM.height[1])).toBe(true);
      const ats = items.map(item => item.at);
      expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    }
    expect(counts.size).toBeGreaterThan(1);
  });
});
