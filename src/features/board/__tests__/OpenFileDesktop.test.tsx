// @vitest-environment jsdom
// src/features/board/__tests__/OpenFileDesktop.test.tsx
// Opening a file on the desktop: one click opens it at once with the full flight, a file read before included;
// the file fits the screen and its document scrolls inside the paper; Escape, a click outside and "Back to the
// board" close it, and the folder flies home and lands.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  test('the folder fades in and rises about 20px over 0.35s, once: no flight, no swing', () => {
    const from = vi.spyOn(Flip, 'from');
    renderAt(`${BASE}/files`);
    fireEvent.click(folderLink('e-lifeboat'));
    expect(from).not.toHaveBeenCalled();
    const folder = document.querySelector('[data-file="folder"]') as HTMLElement;
    const rise = gsap.getTweensOf(folder).find(tween => tween.vars.opacity === 1)!;
    expect(rise.duration()).toBeCloseTo(0.35);
    expect(rise.vars.y).toBe(0);
    expect(gsap.getTweensOf(folder).some(tween => tween.vars.rotationY !== undefined)).toBe(false);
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
    const folder = document.querySelector('[data-file="folder"]') as HTMLElement;
    expect(folder.className).toContain('lg:w-[min(80vw,75rem)]');
    expect(folder.className).toContain('lg:grid-cols-2');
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

  test('the folder flies back with paper.move, then lands with paper.land', () => {
    const from = vi.spyOn(Flip, 'from');
    renderAt(`${BASE}/files`);
    fireEvent.click(folderLink('e-lifeboat'));
    from.mockClear();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(from).toHaveBeenCalledTimes(1);
    const options = from.mock.calls[0][1] as { ease: string; duration: number; onComplete: () => void };
    expect(options).toMatchObject({ ease: 'power3.inOut', duration: 0.6 });
    const home = document.querySelector('[data-board="folder"][data-evidence-id="e-lifeboat"]') as HTMLElement;
    act(() => options.onComplete());
    const landing = gsap.getTweensOf(home).find(tween => tween.vars.ease === 'back.out(1.15)');
    expect(landing).toBeDefined();
  });
});
