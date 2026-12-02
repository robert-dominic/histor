// @vitest-environment jsdom
// src/features/dread/__tests__/GhostFace.test.tsx
// The ghost, drawn in code: it renders in every look, its points of light follow the cursor and stay inside their
// sockets, it holds an eye position it is given, and its "o" mouth shows only when asked (the jump scare asks). The
// carved pumpkin it replaced is gone: no file, and no reference to it anywhere.
import { act, cleanup, render } from '@testing-library/react';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import gsap from 'gsap';
import { afterEach, describe, expect, test, vi } from 'vitest';
import GhostFace from '@/features/dread/GhostFace';
import { FACE_EYES, FACE_SOCKETS, GAZE_RANGE } from '@/lib/face-gaze';
import { FACE_LOOKS, GHOST_TONE } from '@/lib/face-looks';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** A laptop (a fine pointer that hovers), or a touch screen; never reduced motion. */
function stubPointer(fine: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('hover: hover') ? fine : query.includes('no-preference'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }))
  );
}

const flushTweens = () => act(() => gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1)));

/** The ghost drawn 61 by 100 px at the top left of the screen. */
function placeAt(svg: SVGSVGElement) {
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, right: 61, bottom: 100, width: 61, height: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
}

function pointerAt(x: number, y: number) {
  act(() => {
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));
  });
  flushTweens();
}

const gazeOf = (svg: SVGSVGElement) => {
  const points = svg.querySelector('[data-face="gaze"]')!;
  return { x: Number(gsap.getProperty(points, 'x')), y: Number(gsap.getProperty(points, 'y')) };
};

/** True when every point of light, moved by `gaze`, sits inside its socket. */
const insideSockets = (gaze: { x: number; y: number }) =>
  FACE_SOCKETS.every(socket => (gaze.x / socket.rx) ** 2 + (gaze.y / socket.ry) ** 2 < 1);

describe('the ghost', () => {
  test.each(FACE_LOOKS.map(look => [look.id, look] as const))('renders in the %s look: the sheet, two sockets, two points of light, no mouth', (_id, look) => {
    stubPointer(true);
    const { container } = render(<GhostFace look={look} />);
    const svg = container.querySelector<SVGSVGElement>('svg[data-face="svg"]')!;
    expect(svg).not.toBeNull();
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.dataset.ghostLook).toBe(look.id);
    // Drawn in code: no picture at all.
    expect(svg.querySelector('image')).toBeNull();
    expect(svg.querySelector('[data-face="sheet"] path')!.getAttribute('fill')).toBe(look.tone.cloth);
    expect(svg.querySelectorAll('[data-face="socket"]')).toHaveLength(2);
    expect([...svg.querySelectorAll('[data-face="socket"]')].every(socket => socket.getAttribute('fill') === look.tone.socket)).toBe(true);
    expect(svg.querySelectorAll('[data-face="gaze"] [data-face="point"]')).toHaveLength(2);
    expect(svg.querySelector('[data-face="mouth"]')).toBeNull();
  });

  test('without a look, it is the plain bone ghost', () => {
    stubPointer(true);
    const { container } = render(<GhostFace />);
    const svg = container.querySelector<SVGSVGElement>('svg')!;
    expect(svg.dataset.ghostLook).toBe('plain');
    expect(svg.querySelector('[data-face="sheet"] path')!.getAttribute('fill')).toBe(GHOST_TONE.cloth);
  });

  test('the points of light follow the cursor, and stay inside the sockets', () => {
    stubPointer(true);
    const { container } = render(<GhostFace />);
    const svg = container.querySelector<SVGSVGElement>('svg')!;
    placeAt(svg);
    const eyeLine = 100 * (FACE_EYES[0].y / 100);
    pointerAt(2000, eyeLine);
    const right = gazeOf(svg);
    expect(right.x).toBeCloseTo(GAZE_RANGE.x, 3);
    expect(insideSockets(right)).toBe(true);
    pointerAt(-2000, eyeLine);
    const left = gazeOf(svg);
    expect(left.x).toBeCloseTo(-GAZE_RANGE.x, 3);
    expect(insideSockets(left)).toBe(true);
    pointerAt(30, 4000);
    const down = gazeOf(svg);
    expect(down.y).toBeGreaterThan(0);
    expect(down.y).toBeLessThanOrEqual(GAZE_RANGE.y);
    expect(insideSockets(down)).toBe(true);
    // Far off at a corner: still inside.
    pointerAt(-5000, -5000);
    expect(insideSockets(gazeOf(svg))).toBe(true);
  });

  test('mirrored, the points turn the other way, so they still look at the cursor', () => {
    stubPointer(true);
    const { container } = render(<GhostFace mirror />);
    const svg = container.querySelector<SVGSVGElement>('svg')!;
    placeAt(svg);
    pointerAt(2000, 34);
    expect(gazeOf(svg).x).toBeCloseTo(-GAZE_RANGE.x, 3);
  });

  test('on a touch screen they drift on their own, inside the sockets', () => {
    stubPointer(false);
    const { container } = render(<GhostFace />);
    const svg = container.querySelector<SVGSVGElement>('svg')!;
    const points = svg.querySelector('[data-face="gaze"]')!;
    expect(gsap.getTweensOf(points).length).toBeGreaterThan(0);
    flushTweens();
    expect(insideSockets(gazeOf(svg))).toBe(true);
  });

  test('a given eye position is held (clamped to the sockets), and the cursor does not move it', () => {
    stubPointer(true);
    const { container } = render(<GhostFace gaze={{ x: 9, y: 0.5 }} />);
    const svg = container.querySelector<SVGSVGElement>('svg')!;
    placeAt(svg);
    expect(gazeOf(svg)).toEqual({ x: GAZE_RANGE.x, y: 0.5 });
    pointerAt(-2000, 34);
    expect(gazeOf(svg)).toEqual({ x: GAZE_RANGE.x, y: 0.5 });
  });

  test('the "o" mouth shows only when asked for', () => {
    stubPointer(true);
    const { container, rerender } = render(<GhostFace />);
    expect(container.querySelector('[data-face="mouth"]')).toBeNull();
    rerender(<GhostFace mouth />);
    const mouth = container.querySelector('[data-face="mouth"] ellipse')!;
    expect(mouth).not.toBeNull();
    expect(mouth.getAttribute('fill')).toBe(GHOST_TONE.socket);
  });
});

describe('the pumpkin is gone', () => {
  const ROOT = process.cwd();
  const OLD = ['face', 'webp'].join('.');
  const files = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? files(path) : [path];
    });

  test('its picture is not in the repo', () => {
    expect(existsSync(join(ROOT, 'src/costume/textures', OLD))).toBe(false);
  });

  test('no code, script, test, doc or setting refers to it', () => {
    const scanned = [...files('src'), ...files('scripts'), ...files('docs'), ...files('.kiro'), ...files('api'), 'package.json', 'README.md', 'index.html'].filter(path =>
      /\.(ts|tsx|js|mjs|json|md|css|html)$/.test(path)
    );
    const naming = scanned.filter(path => readFileSync(join(ROOT, path), 'utf8').includes(OLD));
    expect(naming).toEqual([]);
  });
});
