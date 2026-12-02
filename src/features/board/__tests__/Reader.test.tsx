// @vitest-environment jsdom
// src/features/board/__tests__/Reader.test.tsx
// The file reader: an open folder with a fixed left page and a pile of sheets on the right. "Next" lifts the top sheet
// up and to the right and fades it; "Back" slides it down again. No text animation, no page turn. Plus its sounds.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import maryCeleste from '@/cases/mary-celeste/case';
import { forgetShownThisLoad } from '@/features/board/hints';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { DESKTOP_QUERY } from '@/lib/use-media-query';

vi.setConfig({ testTimeout: 15_000 });
const CASE = maryCeleste;
const BASE = `/case/${CASE.id}`;

/** A laptop or a phone, with full or reduced motion. */
function stubScreen(desktop: boolean, reduced = false) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches:
        (desktop && (query === DESKTOP_QUERY || query.includes('hover: hover'))) ||
        (reduced ? query.includes('prefers-reduced-motion: reduce') : query.includes('prefers-reduced-motion: no-preference')),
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
const where = () => document.querySelector('[data-reader="where"]')?.textContent;
const current = () => document.querySelector<HTMLElement>('[data-reader-page][data-current="true"]');
const next = () => screen.getByRole('button', { name: /Next/ });
const back = () => screen.getByRole('button', { name: /Back/ });
const finishTweens = () => act(() => gsap.globalTimeline.getChildren(true, true, false).forEach(tween => tween.progress(1)));
/** The longest file: two right pages on a laptop. */
const long = CASE.evidence.find(e => e.id === 'e-legend-survivors')!;

beforeEach(() => {
  continuePastGate();
  localStorage.clear();
  localStorage.setItem('histor:desk-guide-off:mary-celeste', '1');
  localStorage.setItem(`histor:desk-hints:${CASE.id}`, '1');
  forgetShownThisLoad();
});
afterEach(() => {
  resetPhoneGate();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('the reader: a folder with two pages', () => {
  for (const desktop of [true, false]) {
    test(`${desktop ? 'laptop' : 'phone'}: the left page is whole and the pile starts at its first sheet`, () => {
      stubScreen(desktop);
      renderAt(`${BASE}/files/${long.id}`);
      const left = document.querySelector('[data-page-side="left"]')!;
      // The left page never paginates: stamp, title, could support, the pin, related files, sources.
      expect(left.querySelector('[data-file="stamp"]')).not.toBeNull();
      expect(left.querySelector('#file-title')?.textContent).toBe(long.title);
      // No "Could support": the reader thinks for themselves.
      expect(left.querySelector('[data-file="could-support"]')).toBeNull();
      expect(left.querySelector('#pin-question')).not.toBeNull();
      expect(left.querySelector('[data-file="index-card"]')).not.toBeNull();
      // The right page holds only the content.
      expect(document.querySelector('[data-page-side="right"] [data-file="index-card"]')).toBeNull();
      expect(current()?.dataset.readerPage).toBe('0');
      expect(where()).toMatch(/^Page 1 of \d+$/);
    });
  }

  test('no text is animated: the title and the sheets are plain markup', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    expect(document.querySelector('#file-title')?.children.length).toBe(0);
    expect(document.querySelector('[data-file-nib], [data-file-ink], [data-file-pen]')).toBeNull();
    expect(document.querySelector('[data-reader-page] [style*="blur"]')).toBeNull();
  });

  test('opening: the folder rises, then its cover swings open; only transforms and opacity', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    const cover = gsap.getTweensOf(document.querySelector('[data-file="cover"]'));
    expect(cover.some(tween => tween.vars.rotateY === -180)).toBe(true);
    for (const tween of cover) {
      expect(tween.vars.scaleX).toBeUndefined();
      expect(tween.vars.width).toBeUndefined();
    }
  });

  test('Next lifts the top sheet up and to the right and fades it out; Back slides it down again; only that sheet moves', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    const events: StoryEvent[] = [];
    const stop = onStoryEvent(event => events.push(event));
    const top = current()!;
    fireEvent.click(next());
    const lift = gsap.getTweensOf(top).find(tween => tween.vars.opacity === 0)!;
    expect(lift.vars.x).toBeGreaterThan(0);
    expect(lift.vars.y).toBeLessThan(0);
    expect(lift.duration()).toBeCloseTo(0.35);
    // Nothing else moves: not the folder, not the left page, not the other sheets.
    expect(gsap.getTweensOf(document.querySelector('[data-page-side="left"]')).filter(tween => tween.vars.x !== undefined)).toHaveLength(0);
    finishTweens();
    expect(current()?.dataset.readerPage).toBe('1');
    expect(top.style.opacity).toBe('0');
    fireEvent.click(back());
    const returning = current()!;
    expect(returning.dataset.readerPage).toBe('0');
    finishTweens();
    expect(returning.style.opacity).toBe('');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    finishTweens();
    expect(current()?.dataset.readerPage).toBe('1');
    stop();
    expect(events.filter(event => event.type === 'page-turn').map(event => (event as { direction: string }).direction)).toEqual(['next', 'back', 'next']);
  });

  test('the sheets underneath show their edges; the page never scrolls', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    const sheets = [...document.querySelectorAll<HTMLElement>('[data-reader-page]')];
    expect(sheets.length).toBeGreaterThan(1);
    expect(sheets[1].style.transform).toMatch(/translate\(4px, 4px\)/);
    for (const sheet of sheets) {
      expect(sheet.className).toContain('overflow-hidden');
    }
  });
});

describe('reduced motion', () => {
  test('a sheet only fades: no movement', () => {
    stubScreen(true, true);
    renderAt(`${BASE}/files/${long.id}`);
    const top = current()!;
    fireEvent.click(next());
    const tweens = gsap.getTweensOf(top);
    expect(tweens.length).toBeGreaterThan(0);
    for (const tween of tweens) {
      expect(tween.vars.x).toBeUndefined();
      expect(tween.vars.y).toBeUndefined();
      expect(tween.vars.rotationY).toBeUndefined();
      expect(tween.vars.opacity).toBeDefined();
    }
  });
});

describe('the stamp and the portals', () => {
  const ofStatus = (status: 'record' | 'disputed' | 'legend') => CASE.evidence.find(evidence => evidence.status === status)!;
  for (const status of ['record', 'disputed', 'legend'] as const) {
    test(`a ${status} stamp lands once, and the paper takes its status`, () => {
      stubScreen(true);
      const events: StoryEvent[] = [];
      const stop = onStoryEvent(event => events.push(event));
      renderAt(`${BASE}/files/${ofStatus(status).id}`);
      expect(document.querySelector('[data-file="sheet"]')?.hasAttribute('data-revealed')).toBe(false);
      finishTweens();
      stop();
      expect(document.querySelector('[data-file="sheet"]')?.getAttribute('data-revealed')).toBe('true');
      expect(events.filter(event => event.type.startsWith('stamp:')).map(event => event.type)).toEqual([`stamp:${status}`]);
    });
  }

  test('a portal name in the file opens its card', () => {
    stubScreen(true);
    const withPortal = CASE.evidence.find(evidence => JSON.stringify(evidence).includes('{{ref:'))!;
    renderAt(`${BASE}/files/${withPortal.id}`);
    const names = [...document.querySelectorAll<HTMLElement>('[data-reader-page] [data-portal-trigger]')];
    expect(names.length).toBeGreaterThan(0);
    fireEvent.click(names[0]);
    expect(document.querySelector('[data-portal="card"]')).not.toBeNull();
  });
});

describe("the reader's sounds", () => {
  test('it opens and closes with the click (a modal)', () => {
    stubScreen(true);
    const events: StoryEvent[] = [];
    const stop = onStoryEvent(event => events.push(event));
    const { unmount } = renderAt(`${BASE}/files/${long.id}`);
    expect(events).toContainEqual({ type: 'reader', open: true });
    unmount();
    stop();
    expect(events).toContainEqual({ type: 'reader', open: false });
  });
  test('the buttons are marked so the one listener gives no click of its own', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    expect(next().dataset.uiSound).toBe('off');
    expect(back().dataset.uiSound).toBe('off');
  });
});
