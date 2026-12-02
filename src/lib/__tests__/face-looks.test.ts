import { describe, expect, test } from 'vitest';
import { FACE_LOOKS, FACE_VARIANT, GHOST_TONE, SWARM_LOOKS, pickFaceVariant, variantStyle } from '@/lib/face-looks';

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
    // The looks are paint, not CSS filters: only a transform.
    for (const look of FACE_LOOKS) {
      expect(Object.keys(variantStyle({ ...v, look }))).toEqual(['transform']);
    }
  });
  test('every look is the old bone sheet: pale, near-grey cloth, never white, never purple, near-black sockets', () => {
    const rgb = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
    const hsl = (hex: string) => {
      const [r, g, b] = rgb(hex);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const light = (max + min) / 2;
      const sat = max === min ? 0 : (max - min) / (1 - Math.abs(2 * light - 1));
      let hue = 0;
      if (max !== min) {
        hue = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
        hue = (hue * 60 + 360) % 360;
      }
      return { hue, sat, light };
    };
    expect(GHOST_TONE.cloth).toBe('#d9d4c7');
    for (const look of FACE_LOOKS) {
      const cloth = hsl(look.tone.cloth);
      expect(cloth.light, look.id).toBeGreaterThan(0.7);
      expect(cloth.light, look.id).toBeLessThan(0.9);
      expect(cloth.sat, look.id).toBeLessThan(0.25);
      // No purple (and no magenta).
      expect(cloth.sat < 0.05 || cloth.hue < 250 || cloth.hue > 340, look.id).toBe(true);
      expect(hsl(look.tone.shade).sat, look.id).toBeLessThan(0.2);
      expect(hsl(look.tone.socket).light, look.id).toBeLessThan(0.08);
      expect(look.tone.light.toLowerCase(), look.id).not.toBe('#ffffff');
    }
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
