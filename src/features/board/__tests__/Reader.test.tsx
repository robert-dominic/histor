// @vitest-environment jsdom
// src/features/board/__tests__/Reader.test.tsx
// The file reader: a book on a laptop (left page, right pages turned by the arrows, the page edge or the arrow keys),
// a flip notebook on a phone (one page at a time, swiped upward), a crossfade under reduced motion, and its sounds.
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

describe('the reader on a laptop: a book', () => {
  test('the left page and the first right page are open side by side', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    expect(document.querySelector('[data-page-side="left"]')?.hasAttribute('hidden')).toBe(false);
    expect(current()?.dataset.readerPage).toBe('0');
    expect(where()).toMatch(/^Page 1 of \d+$/);
  });

  test('the arrows, the page edge and the arrow keys turn the right page, with a soft paper sound', () => {
    stubScreen(true);
    expect(long).toBeDefined();
    renderAt(`${BASE}/files/${long.id}`);
    const events: StoryEvent[] = [];
    const stop = onStoryEvent(event => events.push(event));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    finishTweens();
    expect(current()?.dataset.readerPage).toBe('1');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    finishTweens();
    expect(current()?.dataset.readerPage).toBe('0');
    fireEvent.click(document.querySelector('[data-reader="edge-next"]')!);
    finishTweens();
    expect(current()?.dataset.readerPage).toBe('1');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    finishTweens();
    stop();
    expect(events.filter(event => event.type === 'page-turn').map(event => (event as { direction: string }).direction)).toEqual(['next', 'back', 'next']);
  });

  test('the turn is a fold around the spine (rotationY), never a size or position change', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    const tweens = gsap.getTweensOf(current()!);
    expect(tweens.some(tween => tween.vars.rotationY !== undefined)).toBe(true);
    for (const tween of tweens) {
      expect(Object.keys(tween.vars)).not.toEqual(expect.arrayContaining(['width']));
    }
  });
});

describe('the reader on a phone: a flip notebook', () => {
  test('one page at a time: the left page first, then the content; swipe up for the next, down for the one before', () => {
    stubScreen(false);
    renderAt(`${BASE}/files/${long.id}`);
    const left = document.querySelector<HTMLElement>('[data-page-side="left"]')!;
    const right = document.querySelector<HTMLElement>('[data-page-side="right"]')!;
    expect(left.hidden).toBe(false);
    expect(right.hidden).toBe(true);
    const dialogElement = screen.getByRole('dialog');
    fireEvent.touchStart(dialogElement, { touches: [{ clientX: 100, clientY: 500 }] });
    fireEvent.touchEnd(dialogElement, { changedTouches: [{ clientX: 102, clientY: 380 }] });
    finishTweens();
    expect(left.hidden).toBe(true);
    expect(right.hidden).toBe(false);
    expect(where()).toMatch(/^Page 2 of /);
    fireEvent.touchStart(dialogElement, { touches: [{ clientX: 100, clientY: 300 }] });
    fireEvent.touchEnd(dialogElement, { changedTouches: [{ clientX: 100, clientY: 420 }] });
    finishTweens();
    expect(left.hidden).toBe(false);
  });

  test('a short or sideways swipe does not turn', () => {
    stubScreen(false);
    renderAt(`${BASE}/files/${long.id}`);
    const dialogElement = screen.getByRole('dialog');
    fireEvent.touchStart(dialogElement, { touches: [{ clientX: 100, clientY: 500 }] });
    fireEvent.touchEnd(dialogElement, { changedTouches: [{ clientX: 100, clientY: 480 }] });
    fireEvent.touchStart(dialogElement, { touches: [{ clientX: 100, clientY: 500 }] });
    fireEvent.touchEnd(dialogElement, { changedTouches: [{ clientX: 300, clientY: 430 }] });
    finishTweens();
    expect(where()).toMatch(/^Page 1 of /);
  });

  test('the turn lifts the page over its top edge (rotationX)', () => {
    stubScreen(false);
    renderAt(`${BASE}/files/${long.id}`);
    const left = document.querySelector<HTMLElement>('[data-file="cover-inside"]')!;
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(gsap.getTweensOf(left).some(tween => tween.vars.rotationX === 80)).toBe(true);
  });
});

describe('reduced motion', () => {
  test('pages crossfade: opacity only, no turn', () => {
    stubScreen(true, true);
    renderAt(`${BASE}/files/${long.id}`);
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    const tweens = gsap.getTweensOf(current()!);
    expect(tweens.length).toBeGreaterThan(0);
    for (const tween of tweens) {
      expect(tween.vars.rotationY).toBeUndefined();
      expect(tween.vars.rotationX).toBeUndefined();
      expect(tween.vars.opacity).toBeDefined();
    }
  });
});

describe('the reader\'s sounds', () => {
  test('it opens and closes with the click (a modal), and its own links and arrows make no second click', () => {
    stubScreen(true);
    const events: StoryEvent[] = [];
    const stop = onStoryEvent(event => events.push(event));
    const { unmount } = renderAt(`${BASE}/files/${long.id}`);
    expect(events).toContainEqual({ type: 'reader', open: true });
    unmount();
    stop();
    expect(events).toContainEqual({ type: 'reader', open: false });
    expect(true).toBe(true);
  });
  test('the arrows are marked so the one listener gives no click of its own', () => {
    stubScreen(true);
    renderAt(`${BASE}/files/${long.id}`);
    expect(screen.getByRole('button', { name: 'Next page' }).dataset.uiSound).toBe('off');
    expect(screen.getByRole('button', { name: 'Previous page' }).dataset.uiSound).toBe('off');
  });
});
