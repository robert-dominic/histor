// src/lib/__tests__/ghost-images.test.ts
// The ghost's two pictures, as `npm run costume:import` makes them (src/lib/ghost-images.ts): every crop inside its
// original, nothing stretched, the eye holes inside both sheet crops, every picture greyed (the face a cold grey,
// fading into black; the sheets keeping their transparency, the peek fading away below), and the shipped files in
// public/ghost/ exactly the size the app expects, small, with transparency where it should be.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { EYE } from '@/lib/eye-watch';
import { COLD, GHOST_IMPORTS, GHOST_SHEET, GREY, HOLE_DARKER_THAN, SCARE_FACE, colourIsRight, ghostFfmpegArgs, ghostFilters, luma, pictureColour } from '@/lib/ghost-images';

/** A WebP file's canvas size and whether it carries transparency (the VP8X chunk's alpha flag). */
function webpInfo(bytes: Buffer): { width: number; height: number; alpha: boolean } {
  expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
  expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3), alpha: (bytes[20] & 0x10) !== 0 };
  }
  // A plain lossy picture: the key frame's size follows its tag and start code.
  expect(chunk).toBe('VP8 ');
  expect([...bytes.subarray(23, 26)]).toEqual([0x9d, 0x01, 0x2a]);
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff, alpha: false };
}

describe('the ghost\'s pictures', () => {
  test('every crop lies inside its original, and every file keeps its crop\'s proportions exactly', () => {
    for (const { name, from, picture } of GHOST_IMPORTS) {
      const { crop } = picture;
      expect(crop.x, name).toBeGreaterThanOrEqual(0);
      expect(crop.y, name).toBeGreaterThanOrEqual(0);
      expect(crop.x + crop.width, name).toBeLessThanOrEqual(from.width);
      expect(crop.y + crop.height, name).toBeLessThanOrEqual(from.height);
      expect(picture.width * crop.height, name).toBe(picture.height * crop.width);
      expect(picture.src, name).toBe(`/ghost/${name}.webp`);
    }
    // The peek's box on the screen has the peek's proportions.
    expect(EYE.width * GHOST_SHEET.peek.crop.height).toBe(EYE.height * GHOST_SHEET.peek.crop.width);
  });

  test('the eye holes lie inside both sheet crops, in their upper part, the left one left, neither touching the other', () => {
    const [left, right] = GHOST_SHEET.holes;
    expect(left.x).toBeLessThan(right.x);
    expect(left.x + left.rx).toBeLessThan(right.x - right.rx);
    for (const version of ['peek', 'full'] as const) {
      const { crop } = GHOST_SHEET[version];
      for (const hole of GHOST_SHEET.holes) {
        expect(hole.x - hole.ry, version).toBeGreaterThan(crop.x);
        expect(hole.x + hole.ry, version).toBeLessThan(crop.x + crop.width);
        expect(hole.y - hole.ry, version).toBeGreaterThan(crop.y);
        expect(hole.y + hole.ry, version).toBeLessThan(crop.y + crop.height / 2);
      }
    }
    // Taller than wide, a little uneven, as measured.
    for (const hole of GHOST_SHEET.holes) {
      expect(hole.ry).toBeGreaterThan(hole.rx);
      expect(Math.abs(hole.tilt)).toBeLessThan(15);
    }
    expect(left.y).not.toBe(right.y);
  });

  test('every picture is greyed; the sheets keep their transparency and the peek fades below; the face turns a cold grey and fades into black', () => {
    for (const item of GHOST_IMPORTS) {
      const filters = ghostFilters(item);
      expect(filters, item.name).toContain(GREY);
      expect(filters.startsWith(`crop=${item.picture.crop.width}:${item.picture.crop.height}:${item.picture.crop.x}:${item.picture.crop.y},`), item.name).toBe(true);
      expect(filters, item.name).toContain(`scale=${item.picture.width}:${item.picture.height}:flags=lanczos`);
      expect(filters.endsWith(item.alpha ? 'format=bgra' : 'format=yuv420p'), item.name).toBe(true);
      // The grey comes before anything else touches the colours.
      expect(filters.indexOf(GREY), item.name).toBeLessThan(filters.indexOf('scale='));
    }
    const [peek, full, face] = GHOST_IMPORTS;
    expect(ghostFilters(peek)).toContain(":a='alpha(X,Y)*(");
    expect(ghostFilters(full)).not.toContain('geq');
    expect(ghostFilters(face)).toContain(COLD);
    expect(ghostFilters(face)).toContain('hypot(');
    expect(ghostFilters(face)).not.toContain('alpha(');
    // In the grey mix every channel takes the same weights.
    const weights = GREY.replace('colorchannelmixer=', '').split(':').map(part => part.split('='));
    expect(weights).toHaveLength(9);
    expect(new Set(weights.map(([, value]) => value)).size).toBe(3);
    const args = ghostFfmpegArgs('in.png', 'out.webp', peek, 80);
    expect(args).toEqual(expect.arrayContaining(['-i', 'in.png', '-c:v', 'libwebp', '-quality', '80', 'out.webp']));
    expect(args[args.indexOf('-vf') + 1]).toBe(ghostFilters(peek));
  });

  test('the check of a made picture: grey is grey, a cold grey is never warm', () => {
    const pixels = (...rgba: number[][]) => Uint8Array.from(rgba.flat());
    expect(colourIsRight(pictureColour(pixels([200, 200, 200, 255], [90, 91, 90, 255], [255, 0, 0, 0])), 'grey')).toBe(true);
    expect(colourIsRight(pictureColour(pixels([200, 180, 170, 255])), 'grey')).toBe(false);
    expect(colourIsRight(pictureColour(pixels([110, 115, 120, 255], [60, 63, 66, 255], [10, 10, 10, 255])), 'cold')).toBe(true);
    expect(colourIsRight(pictureColour(pixels([120, 115, 110, 255])), 'cold')).toBe(false);
    // Nothing visible is not a picture.
    expect(colourIsRight(pictureColour(pixels([0, 0, 0, 0])), 'grey')).toBe(false);
    expect(luma(255, 255, 255)).toBeCloseTo(255);
    expect(HOLE_DARKER_THAN).toBeLessThan(luma(200, 200, 200));
  });

  test.each(GHOST_IMPORTS.map(item => [item.name, item] as const))('public/ghost/%s.webp: the shipped file is the size the app expects, small, and see-through only where it should be', (_name, item) => {
    const path = join(process.cwd(), 'public', item.picture.src);
    const info = webpInfo(readFileSync(path));
    expect(info.width).toBe(item.picture.width);
    expect(info.height).toBe(item.picture.height);
    expect(info.alpha).toBe(item.alpha);
    expect(statSync(path).size).toBeLessThanOrEqual(item.picture.maxBytes);
  });

  test('the face is the scare\'s, made from its own picture; the sheet\'s two versions come from the one sheet', () => {
    expect(GHOST_IMPORTS.filter(item => item.from === SCARE_FACE.source).map(item => item.picture)).toEqual([SCARE_FACE.flash]);
    expect(GHOST_IMPORTS.filter(item => item.from === GHOST_SHEET.source).map(item => item.picture)).toEqual([GHOST_SHEET.peek, GHOST_SHEET.full]);
  });
});
