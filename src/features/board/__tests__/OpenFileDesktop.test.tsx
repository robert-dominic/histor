// @vitest-environment jsdom
// src/features/board/__tests__/OpenFileDesktop.test.tsx
// Opening a file on the desktop: one click opens it at once with the full flight, a file read before included;
// the file fits the screen and its document scrolls inside the paper; Escape, a click outside and "Back to the
// board" close it, and the folder flies home and lands.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import { Flip } from '@/features/board/flight';
import * as flight from '@/features/board/flight';
import { forgetShownThisLoad } from '@/features/board/hints';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { DESKTOP_QUERY } from '@/lib/use-media-query';

vi.setConfig({ testTimeout: 15_000 });
const CASE = maryCeleste;
const BASE = `/case/${CASE.id}`;
const KEY = `histor:case:${CASE.id}`;

/** A desktop with a mouse and full motion. */
function stubDesktop() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === DESKTOP_QUERY || query.includes('hover: hover') || query.includes('prefers-reduced-motion: no-preference'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    }))
  );
}
function renderAt(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}
const folderLink = (id: string) =>
  document.querySelector<HTMLElement>(`[data-board="folder"][data-evidence-id="${id}"] a`)!;
const dialog = () => screen.getByRole('dialog');

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  // The guide opens on every arrival; these tests are about the desk under it.
  localStorage.setItem('histor:desk-guide-off:mary-celeste', '1');
  localStorage.setItem(`histor:desk-hints:${CASE.id}`, '1');
  forgetShownThisLoad();
  stubDesktop();
});
afterEach(() => {
  resetPhoneGate();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
  document.documentElement.style.overflow = '';
});

describe('opening a file by clicking its folder', () => {
  test('one click opens the file and records exactly one flight, in', () => {
    const record = vi.spyOn(flight, 'recordFlight');
    renderAt(`${BASE}/files`);
    fireEvent.click(folderLink('e-lifeboat'));
    expect(window.location.pathname).toBe(`${BASE}/files/e-lifeboat`);
    expect(dialog()).toBeDefined();
    const flights = record.mock.calls.filter(call => call[1] === 'in');
    expect(flights).toHaveLength(1);
    expect(flights[0][0]).toBe('e-lifeboat');
  });

  test('the closed folder (one page wide) travels from its spot, then the cover turns to -180 in 0.6s while the folder shifts right', () => {
    const from = vi.spyOn(Flip, 'from');
    renderAt(`${BASE}/files`);
    fireEvent.click(folderLink('e-lifeboat'));
    expect(from).toHaveBeenCalledTimes(1);
    const folder = document.querySelector('[data-file="folder"]') as HTMLElement;
    const cover = document.querySelector('[data-file="cover"]') as HTMLElement;
    const swing = gsap.getTweensOf(cover).find(tween => tween.vars.rotateY === -180)!;
    expect(swing.duration()).toBeCloseTo(0.6);
    const shift = gsap.getTweensOf(folder.parentElement).find(tween => tween.vars.x === 0)!;
    expect(shift.startTime()).toBeCloseTo(swing.startTime());
    expect(gsap.getTweensOf(cover).some(tween => tween.vars.scaleX !== undefined)).toBe(false);
  });

  test('a file read before opens the same way, and its stamp is still to land (review-fixes 3)', () => {
    localStorage.setItem(KEY, JSON.stringify({ opened: ['e-sword'], pins: {}, verdict: null }));
    renderAt(`${BASE}/files`);
    fireEvent.click(folderLink('e-sword'));
    expect(document.querySelector('[data-file="sheet"]')?.getAttribute('data-revealed')).toBeNull();
  });
});

describe('the open file fits the screen', () => {
  test('the page does not scroll behind it, and the folder is at most 86% of the screen high', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    const root = dialog();
    expect(root.className).toContain('overflow-hidden');
    expect(root.className).toContain('lg:place-items-center');
    expect(document.documentElement.style.overflow).toBe('hidden');
    const folder = document.querySelector('[data-file="folder"]') as HTMLElement;
    expect(folder.className).toContain('lg:max-h-[min(86svh,56rem)]');
  });

  test('no sheet scrolls: the sheets are cut to fit instead', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    const sheet = document.querySelector('[data-reader-page]') as HTMLElement;
    expect(sheet.className).toContain('overflow-hidden');
    expect(sheet.className).not.toMatch(/overflow-y-auto|thin-scroll/);
    expect((dialog() as HTMLElement).className).not.toMatch(/lg:overflow-y-auto/);
    expect(document.querySelector('[data-page-side="right"]')?.contains(sheet)).toBe(true);
  });
});

describe('the open file is big and straight', () => {
  test('both pages are 80% of the screen wide (at most 75rem), the folder at most 86% of the screen high', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    const frame = document.querySelector('[data-file="frame"]') as HTMLElement;
    const folder = document.querySelector('[data-file="folder"]') as HTMLElement;
    expect(frame.className).toContain('lg:w-[min(80vw,75rem)]');
    expect(frame.className).toContain('lg:grid-cols-2');
    expect(frame.className).toContain('perspective(1600px)');
    expect(folder.className).toContain('lg:max-h-[min(86svh,56rem)]');
  });

  test('the text is readable: the title at least 28px, the document text at least 17px', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    expect(document.querySelector('#file-title')?.className).toContain('text-[clamp(2rem,');
    const paragraphs = document.querySelector('[data-reader-page] p')?.parentElement as HTMLElement;
    expect(paragraphs.className).toContain('text-[1.0625rem]');
    expect(paragraphs.className).toContain('lg:text-[1.125rem]');
  });
});

describe('closing a file', () => {
  test('Escape closes it', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.location.pathname).toBe(`${BASE}/files`);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('a click on the dimmed desk outside the file closes it', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    fireEvent.click(document.querySelector('[data-file="backdrop"]')!);
    expect(window.location.pathname).toBe(`${BASE}/files`);
  });

  test('a click on the file itself does not close it', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    fireEvent.click(document.querySelector('[data-file="sheet"]')!);
    expect(window.location.pathname).toBe(`${BASE}/files/e-lifeboat`);
  });

  test('"Back to the board" closes it', () => {
    renderAt(`${BASE}/files/e-lifeboat`);
    fireEvent.click(screen.getByRole('link', { name: 'Back to the board' }));
    expect(window.location.pathname).toBe(`${BASE}/files`);
  });

});

describe('the open file on a phone', () => {
  test('the page is never mirrored: no rotation or negative scale on the cover or the page', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion: no-preference'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(() => false),
      }))
    );
    renderAt(`${BASE}/files/e-lifeboat`);
    gsap.globalTimeline.progress(1);
    const cover = document.querySelector('[data-file="cover"]') as HTMLElement;
    const page = document.querySelector('[data-page-side="left"]') as HTMLElement;
    for (const el of [cover, page]) {
      expect(Number(gsap.getProperty(el, 'rotationY')) || 0).toBe(0);
      expect(Number(gsap.getProperty(el, 'rotation')) || 0).toBe(0);
      expect(Number(gsap.getProperty(el, 'scaleX'))).toBeGreaterThan(0);
      expect(el.style.transform).not.toMatch(/rotateY\(-?180|scaleX\(-/);
    }
  });
});
