// @vitest-environment jsdom
// src/features/dread/__tests__/GhostSheet.test.tsx
// The ghost, the grey sheet picture: it renders in every look (a faint cold tint only on the tinted ones, and never a
// CSS filter), as the peek and as the full-length ghost; its points of light follow the cursor and stay inside the
// picture's eye holes wherever the cursor goes, mirrored or not; on touch they drift, inside the holes; under reduced
// motion they stay still. The ghost once drawn in code is gone, and so is the carved pumpkin before it: no file, and
// no reference to either anywhere.
import { act, cleanup, render } from '@testing-library/react';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import gsap from 'gsap';
import { afterEach, describe, expect, test, vi } from 'vitest';
import GhostSheet from '@/features/dread/GhostSheet';
import { EYES_AT, GAZE_RANGE } from '@/lib/face-gaze';
import { FACE_LOOKS } from '@/lib/face-looks';
import { GHOST_SHEET } from '@/lib/ghost-images';
import { eyesInHoles } from '@/test/ghost-holes';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** A laptop (a fine pointer that hovers), or a touch screen; reduced motion or not. */
function stubPointer(fine: boolean, reduced = false) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('hover: hover') ? fine : query.includes('no-preference') ? !reduced : query.includes('reduce') ? reduced : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }))
  );
}

const flushTweens = () => act(() => gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1)));

/** The peek, 80 by 120 px, at the top left of the screen (its eyes about 38 px in and 42 px down). */
function placeAt(root: HTMLElement) {
  root.getBoundingClientRect = () => ({ left: 0, top: 0, right: 80, bottom: 120, width: 80, height: 120, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
}

function pointerAt(x: number, y: number) {
  act(() => {
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));
  });
  flushTweens();
}

const sheetIn = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-ghost="sheet"]')!;
const gazeOf = (root: HTMLElement) => {
  const points = root.querySelector('[data-ghost="gaze"]')!;
  return { x: Number(gsap.getProperty(points, 'x')), y: Number(gsap.getProperty(points, 'y')) };
};

describe('the ghost', () => {
  test.each(FACE_LOOKS.map(look => [look.id, look] as const))('renders in the %s look: the grey picture, its tint only if it has one, two points of light', (_id, look) => {
    stubPointer(true);
    const { container } = render(<GhostSheet version="peek" look={look} />);
    const root = sheetIn(container);
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.dataset.ghostLook).toBe(look.id);
    expect(root.querySelector('img')!.getAttribute('src')).toBe(GHOST_SHEET.peek.src);
    expect(root.querySelector('img')!.getAttribute('alt')).toBe('');
    const tint = root.querySelector<HTMLElement>('[data-ghost="tint"]');
    if (look.tint === null) {
      expect(tint).toBeNull();
    } else {
      // A faint cold colour multiplied over the sheet, cut to the sheet's own shape.
      const [r, g, b] = [1, 3, 5].map(at => parseInt(look.tint!.slice(at, at + 2), 16));
      expect(tint!.style.backgroundColor).toBe(`rgb(${r}, ${g}, ${b})`);
      expect(tint!.className).toContain('mix-blend-multiply');
    }
    // Paint, never a CSS filter.
    expect([root, ...root.querySelectorAll<HTMLElement>('*')].every(element => (element.style?.filter ?? '') === '')).toBe(true);
    expect(root.querySelectorAll('[data-ghost="gaze"] [data-ghost="point"]')).toHaveLength(2);
  });

  test('without a look, it is the plain grey sheet', () => {
    stubPointer(true);
    const { container } = render(<GhostSheet version="peek" />);
    expect(sheetIn(container).dataset.ghostLook).toBe('plain');
    expect(sheetIn(container).querySelector('[data-ghost="tint"]')).toBeNull();
  });

  test.each(['peek', 'full'] as const)('the %s version: its picture, its proportions, the points over the holes in the picture\'s own pixels', version => {
    stubPointer(true);
    const { container } = render(<GhostSheet version={version} look={FACE_LOOKS[2]} />);
    const root = sheetIn(container);
    const { src, crop } = GHOST_SHEET[version];
    expect(root.dataset.ghostVersion).toBe(version);
    expect(root.querySelector('img')!.getAttribute('src')).toBe(src);
    expect(root.style.aspectRatio).toBe(`${crop.width} / ${crop.height}`);
    expect(root.querySelector('svg')!.getAttribute('viewBox')).toBe(`${crop.x} ${crop.y} ${crop.width} ${crop.height}`);
    const points = [...root.querySelectorAll('[data-ghost="point"]')].map(point => ({ x: Number(point.getAttribute('cx')), y: Number(point.getAttribute('cy')) }));
    expect(points).toEqual(EYES_AT);
  });

  test('the points of light follow the cursor, and stay inside the holes wherever it goes', () => {
    stubPointer(true);
    const { container } = render(<GhostSheet version="peek" />);
    const root = sheetIn(container);
    placeAt(root);
    // Far to the right and left, at the eyes' height: all the way round.
    pointerAt(2000, 42);
    expect(gazeOf(root).x).toBeCloseTo(GAZE_RANGE.x, 3);
    pointerAt(-2000, 42);
    expect(gazeOf(root).x).toBeCloseTo(-GAZE_RANGE.x, 3);
    pointerAt(38, 4000);
    expect(gazeOf(root).y).toBeCloseTo(GAZE_RANGE.y, 3);
    // Everywhere else: near and far, in every direction.
    for (let step = 0; step < 72; step += 1) {
      const angle = (2 * Math.PI * step) / 72;
      for (const reach of [5, 60, 200, 900, 5000]) {
        pointerAt(38 + Math.cos(angle) * reach, 42 + Math.sin(angle) * reach);
        const gaze = gazeOf(root);
        expect(eyesInHoles(gaze), `cursor ${reach}px away at ${step * 5} degrees: ${gaze.x}, ${gaze.y}`).toBe(true);
      }
    }
  });

  test('mirrored, the points turn the other way, so they still look at the cursor, inside the holes', () => {
    stubPointer(true);
    const { container } = render(<GhostSheet version="peek" mirror />);
    const root = sheetIn(container);
    placeAt(root);
    pointerAt(2000, 42);
    expect(gazeOf(root).x).toBeCloseTo(-GAZE_RANGE.x, 3);
    expect(eyesInHoles(gazeOf(root))).toBe(true);
    pointerAt(-2000, -2000);
    expect(eyesInHoles(gazeOf(root))).toBe(true);
  });

  test('the full-length ghost\'s points follow the cursor too, inside the holes', () => {
    stubPointer(true);
    const { container } = render(<GhostSheet version="full" />);
    const root = sheetIn(container);
    root.getBoundingClientRect = () => ({ left: 100, top: 0, right: 171, bottom: 200, width: 71, height: 200, x: 100, y: 0, toJSON: () => ({}) }) as DOMRect;
    pointerAt(-3000, 3000);
    expect(gazeOf(root).x).toBeLessThan(0);
    expect(gazeOf(root).y).toBeGreaterThan(0);
    expect(eyesInHoles(gazeOf(root))).toBe(true);
  });

  test('on a touch screen they drift on their own, inside the holes', () => {
    stubPointer(false);
    const { container } = render(<GhostSheet version="peek" />);
    const root = sheetIn(container);
    const points = root.querySelector('[data-ghost="gaze"]')!;
    expect(gsap.getTweensOf(points).length).toBeGreaterThan(0);
    for (let drift = 0; drift < 12; drift += 1) {
      flushTweens();
      expect(eyesInHoles(gazeOf(root))).toBe(true);
    }
  });

  test('under reduced motion they stay still, at the holes\' centres', () => {
    stubPointer(true, true);
    const { container } = render(<GhostSheet version="peek" />);
    const root = sheetIn(container);
    placeAt(root);
    pointerAt(2000, 42);
    expect(gsap.getTweensOf(root.querySelector('[data-ghost="gaze"]')!)).toHaveLength(0);
    expect(gazeOf(root)).toEqual({ x: 0, y: 0 });
  });
});

const ROOT = process.cwd();
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
/** Every code, script, test, doc and setting file (the build diary, KIRO_LOG.md, keeps its history). */
const scanned = () =>
  [...files('src'), ...files('scripts'), ...files('docs'), ...files('.kiro'), ...files('api'), 'package.json', 'README.md', 'index.html'].filter(path =>
    /\.(ts|tsx|js|mjs|json|md|css|html)$/.test(path)
  );

describe('the ghost drawn in code is gone', () => {
  // Its component's name, put together here so this file does not name it.
  const OLD = ['Ghost', 'Face'].join('');

  test('its component is not in the repo', () => {
    expect(existsSync(join(ROOT, 'src/features/dread', `${OLD}.tsx`))).toBe(false);
  });

  test('no code, script, test, doc or setting refers to it', () => {
    expect(scanned().filter(path => readFileSync(join(ROOT, path), 'utf8').includes(OLD))).toEqual([]);
  });
});

describe('the pumpkin is gone', () => {
  const OLD = ['face', 'webp'].join('.');

  test('its picture is not in the repo', () => {
    expect(existsSync(join(ROOT, 'src/costume/textures', OLD))).toBe(false);
  });

  test('no code, script, test, doc or setting refers to it', () => {
    expect(scanned().filter(path => readFileSync(join(ROOT, path), 'utf8').includes(OLD))).toEqual([]);
  });
});
