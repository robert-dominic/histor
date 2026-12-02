// src/lib/__tests__/face-looks.test.ts
// The ghost's six looks, applied to the grey sheet picture: grey and ghostly, translucent, three faint cold tints and
// clear; never strong colour, never a warm one (the sheet's stains must read as old dirt, never as blood), never a
// CSS filter. And the swarm's layout.
import { describe, expect, test } from 'vitest';
import { FACE_LOOKS, FACE_VARIANT, SWARM, SWARM_LOOKS, pickFaceVariant, swarmLayout, variantStyle } from '@/lib/face-looks';

const rgb = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
/** The hue in degrees, and the chroma as a share of the brightest channel (0 for a grey). */
function hueAndChroma(hex: string) {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) {
    return { hue: 0, chroma: 0 };
  }
  const span = max - min;
  const hue = max === r ? ((g - b) / span) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return { hue: (hue * 60 + 360) % 360, chroma: span / max };
}

describe('face looks', () => {
  test('six: two ghostly, three tinted, one clear; none at full opacity', () => {
    expect(FACE_LOOKS).toHaveLength(6);
    expect(FACE_LOOKS.filter(look => look.kind === 'ghost')).toHaveLength(2);
    expect(FACE_LOOKS.filter(look => look.kind === 'tinted')).toHaveLength(3);
    expect(FACE_LOOKS.filter(look => look.kind === 'clear')).toHaveLength(1);
    expect(FACE_LOOKS.every(look => look.opacity > 0 && look.opacity < 1)).toBe(true);
    // Translucent is fainter than grey and ghostly; clear is the most visible.
    const [pale, faint] = FACE_LOOKS.filter(look => look.kind === 'ghost');
    expect(faint.opacity).toBeLessThan(pale.opacity);
    expect(Math.max(...FACE_LOOKS.map(look => look.opacity))).toBe(FACE_LOOKS.find(look => look.kind === 'clear')!.opacity);
    expect(SWARM_LOOKS).toEqual(FACE_LOOKS.filter(look => look.kind === 'tinted'));
  });

  test('only the tinted looks tint the grey sheet, and each only faintly, in a cold colour', () => {
    for (const look of FACE_LOOKS) {
      if (look.kind !== 'tinted') {
        expect(look.tint, look.id).toBeNull();
        continue;
      }
      expect(look.tint, look.id).toMatch(/^#[0-9a-f]{6}$/);
      const { hue, chroma } = hueAndChroma(look.tint!);
      // Faint: near white, so multiplied over the grey sheet it leaves a breath of colour.
      expect(Math.min(...rgb(look.tint!)), look.id).toBeGreaterThan(200);
      expect(chroma, look.id).toBeGreaterThan(0.03);
      expect(chroma, look.id).toBeLessThan(0.12);
      // Cold: from a sickly green to a cold blue. Never red, orange, brown, yellow, purple or pink.
      expect(hue, look.id).toBeGreaterThanOrEqual(90);
      expect(hue, look.id).toBeLessThanOrEqual(230);
      const [r, g, b] = rgb(look.tint!);
      expect(r, look.id).toBeLessThan(Math.max(g, b));
    }
    // No two tints alike.
    expect(new Set(SWARM_LOOKS.map(look => look.tint)).size).toBe(SWARM_LOOKS.length);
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

  test('the style mirrors with a negative horizontal scale, and is only a transform (no CSS filter)', () => {
    const v = { look: FACE_LOOKS[0], scale: 1, tilt: 5, mirror: true };
    expect(variantStyle(v).transform).toContain('scale(-1.000, 1.000)');
    for (const look of FACE_LOOKS) {
      expect(Object.keys(variantStyle({ ...v, look }))).toEqual(['transform']);
    }
  });
});

describe('the swarm layout', () => {
  test('6 to 10 full-length ghosts, tinted looks, spread across the width, in range', () => {
    const counts = new Set<number>();
    for (let i = 0; i < 200; i += 1) {
      const items = swarmLayout();
      counts.add(items.length);
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(10);
      expect(items.every(item => item.variant.look.kind === 'tinted' && item.at > 0 && item.at < 1)).toBe(true);
      expect(items.every(item => item.height >= SWARM.height[0] && item.height <= SWARM.height[1])).toBe(true);
      expect(items.every(item => item.thread >= SWARM.thread[0] && item.thread <= SWARM.thread[1])).toBe(true);
      const ats = items.map(item => item.at);
      expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    }
    expect(counts.size).toBeGreaterThan(1);
    // The longest thread and the tallest ghost together stay in the upper part of the screen.
    expect(SWARM.thread[1] + SWARM.height[1]).toBeLessThanOrEqual(430);
  });
});
