// @vitest-environment jsdom
// src/features/board/__tests__/PinMenu.test.tsx
// The Pin menu is a popover over the file: it takes no layout space, opens and closes with an animation, lists
// "Back to the floor" for a pinned file on a desktop, and keeps its keyboard behaviour.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '@/App';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import maryCeleste from '@/cases/mary-celeste/case';
import PinMenu from '@/features/board/PinMenu';
import { forgetShownThisLoad } from '@/features/board/hints';
import { continuePastGate, resetPhoneGate } from '@/lib/phone-gate';
import { DESKTOP_QUERY } from '@/lib/use-media-query';
import { stubMatchMedia } from '@/test/match-media';

vi.setConfig({ testTimeout: 15_000 });
const CASE = maryCeleste;
const BASE = `/case/${CASE.id}`;
const KEY = `histor:case:${CASE.id}`;

/** The menu, shown or not (a hidden menu is not in the accessibility tree). */
const menu = () => document.querySelector<HTMLElement>('[role="menu"]')!;
const button = () => screen.getByRole('button', { name: 'Pin to…' });
const finish = (element: Element) => gsap.getTweensOf(element).forEach(tween => tween.progress(1));

describe('PinMenu as a popover', () => {
  beforeEach(() => stubMatchMedia());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  test('floats over the file: fixed on the screen, anchored to its button, and it takes no layout space', () => {
    const { container } = render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    const wrapper = container.querySelector('[data-file="pin-menu"]') as HTMLElement;
    expect(menu().className).toContain('fixed');
    const before = wrapper.outerHTML;
    fireEvent.click(button());
    // Opening changes only the menu: the button and its wrapper stay as they were.
    expect(wrapper.outerHTML.replace('aria-expanded="true"', 'aria-expanded="false"')).toBe(before);
  });

  test('opens with an animation: a short scale and fade (hover), then its items', () => {
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    expect(menu().hidden).toBe(true);
    fireEvent.click(button());
    expect(menu().hidden).toBe(false);
    const tweens = gsap.getTweensOf(menu());
    expect(tweens.length).toBeGreaterThan(0);
    expect(tweens[0].vars.ease).toBe('power2.out');
    expect(tweens[0].vars.duration).toBe(0.2);
    expect(gsap.getTweensOf(within(menu()).getAllByRole('menuitemradio')[0]).length).toBeGreaterThan(0);
  });

  test('closes with an animation that is quicker than the opening, and is hidden when it ends', () => {
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    fireEvent.click(button());
    finish(menu());
    fireEvent.click(button());
    expect(menu().hidden).toBe(false);
    const closing = gsap.getTweensOf(menu())[0];
    expect(closing.vars.duration as number).toBeLessThan(0.2);
    expect(closing.vars.ease).toBe('power2.in');
    closing.progress(1);
    expect(menu().hidden).toBe(true);
  });

  test('opens downward when there is room on the screen, and upward when there is not', () => {
    vi.stubGlobal('innerHeight', 800);
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    const wrapper = document.querySelector('[data-file="pin-menu"]') as HTMLElement;
    Object.defineProperty(menu(), 'scrollHeight', { configurable: true, value: 300 });
    wrapper.getBoundingClientRect = () => ({ top: 100, bottom: 140, left: 40 }) as DOMRect;
    fireEvent.click(button());
    expect(menu().dataset.placement).toBe('down');
    expect(menu().style.top).toBe('148px');
    expect(menu().style.maxHeight).toBe('');
    fireEvent.click(button());
    finish(menu());
    // No room below the button, and room above it.
    wrapper.getBoundingClientRect = () => ({ top: 650, bottom: 690, left: 40 }) as DOMRect;
    fireEvent.click(button());
    expect(menu().dataset.placement).toBe('up');
    expect(menu().style.bottom).toBe(`${800 - 650 + 8}px`);
    expect(menu().style.maxHeight).toBe('');
  });

  test('is never inside a container that could clip it: it is rendered straight into the page body', () => {
    render(
      <div style={{ overflow: 'hidden', height: 40 }} className="overflow-hidden">
        <PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />
      </div>
    );
    fireEvent.click(button());
    expect(menu().parentElement).toBe(document.body);
  });

  test('every option stays reachable: inside the screen, with its own scroll when the screen is too short', () => {
    vi.stubGlobal('innerHeight', 300);
    vi.stubGlobal('innerWidth', 400);
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    const wrapper = document.querySelector('[data-file="pin-menu"]') as HTMLElement;
    Object.defineProperty(menu(), 'scrollHeight', { configurable: true, value: 420 });
    Object.defineProperty(menu(), 'offsetWidth', { configurable: true, value: 288 });
    wrapper.getBoundingClientRect = () => ({ top: 200, bottom: 240, left: 300 }) as DOMRect;
    fireEvent.click(button());
    // More room above (184px) than below (44px): upward, capped to the room, and it scrolls.
    expect(menu().dataset.placement).toBe('up');
    expect(menu().style.maxHeight).toBe('184px');
    expect(menu().className).toContain('overflow-y-auto');
    // Never past the right edge of the screen.
    expect(menu().style.left).toBe(`${400 - 8 - 288}px`);
  });

  test('choosing an option in the menu does not count as a click outside: it pins and the menu closes', () => {
    const onPin = vi.fn();
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={onPin} />);
    fireEvent.click(button());
    const first = within(menu()).getAllByRole('menuitemradio')[0];
    fireEvent.pointerDown(first);
    expect(button().getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(first);
    expect(onPin).toHaveBeenCalledWith(CASE.theories[0].id);
  });

  test('"Back to the floor" is listed for a pinned file when it can be unpinned, and for no other', () => {
    const { rerender } = render(
      <PinMenu theories={CASE.theories} current={CASE.theories[0].id} onPin={() => undefined} onUnpin={() => undefined} />
    );
    fireEvent.click(button());
    const labels = within(menu()).getAllByRole('menuitemradio').map(item => item.textContent!.replace('✓', ''));
    expect(labels).toEqual([...CASE.theories.map(theory => theory.title), 'None of them', 'Back to the floor']);
    rerender(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} onUnpin={() => undefined} />);
    expect(within(menu()).queryByRole('menuitemradio', { name: 'Back to the floor' })).toBeNull();
    rerender(<PinMenu theories={CASE.theories} current={CASE.theories[0].id} onPin={() => undefined} />);
    expect(within(menu()).queryByRole('menuitemradio', { name: 'Back to the floor' })).toBeNull();
  });

  test('a set-aside file lists it too, and choosing it calls unpin, not pin', () => {
    const onPin = vi.fn();
    const onUnpin = vi.fn();
    render(<PinMenu theories={CASE.theories} current="none" onPin={onPin} onUnpin={onUnpin} />);
    fireEvent.click(button());
    fireEvent.click(within(menu()).getByRole('menuitemradio', { name: 'Back to the floor' }));
    expect(onUnpin).toHaveBeenCalledTimes(1);
    expect(onPin).not.toHaveBeenCalled();
    // "Back to the floor" is never the checked item.
    expect(within(menu()).getByRole('menuitemradio', { name: 'None of them' }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu()).getByRole('menuitemradio', { name: 'Back to the floor' }).getAttribute('aria-checked')).toBe('false');
  });

  test('keeps its keyboard behaviour: arrows, Home and End, Escape back to the button', () => {
    render(<PinMenu theories={CASE.theories} current={CASE.theories[0].id} onPin={() => undefined} onUnpin={() => undefined} />);
    fireEvent.keyDown(button(), { key: 'ArrowDown' });
    const items = within(menu()).getAllByRole('menuitemradio');
    fireEvent.keyDown(menu(), { key: 'End' });
    expect(document.activeElement).toBe(items[items.length - 1]);
    fireEvent.keyDown(menu(), { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu(), { key: 'Escape' });
    expect(document.activeElement).toBe(button());
  });

  test('reduced motion: it only fades, with no scale', () => {
    vi.unstubAllGlobals();
    stubMatchMedia({ reducedMotion: true });
    render(<PinMenu theories={CASE.theories} current={undefined} onPin={() => undefined} />);
    fireEvent.click(button());
    const tween = gsap.getTweensOf(menu())[0];
    expect(tween.vars.scale).toBeUndefined();
    expect(tween.vars.opacity).toBe(1);
  });
});

describe('in the open file, on a desktop', () => {
  function stubDesktop() {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === DESKTOP_QUERY || query.includes('hover: hover') || query.includes('no-preference'),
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
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
    document.documentElement.style.overflow = '';
  });
  const openFile = (id: string) => {
    window.history.pushState({}, '', `${BASE}/files/${id}`);
    return render(<App />);
  };

  test('opening the menu does not move the file: the frame and its document are untouched', () => {
    openFile('e-lifeboat');
    const frame = document.querySelector('[data-file="folder"]') as HTMLElement;
    const styleBefore = frame.getAttribute('style');
    const classBefore = frame.className;
    fireEvent.click(button());
    expect(frame.getAttribute('style')).toBe(styleBefore);
    expect(frame.className).toBe(classBefore);
    expect(document.querySelector('[data-reader-page]')?.scrollTop).toBe(0);
  });

  test('"Back to the floor" unpins the file and it lies on the floor again, still opened', () => {
    localStorage.setItem(KEY, JSON.stringify({ opened: ['e-lifeboat'], pins: { 'e-lifeboat': CASE.theories[0].id }, verdict: null }));
    openFile('e-lifeboat');
    fireEvent.click(button());
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Back to the floor' }));
    const saved = JSON.parse(localStorage.getItem(KEY)!);
    expect(saved.pins).toEqual({});
    expect(saved.opened).toEqual(['e-lifeboat']);
    // Closing the file, the folder is on the floor with its stamp.
    fireEvent.keyDown(window, { key: 'Escape' });
    const folder = document.querySelector('[data-board="floor"] [data-evidence-id="e-lifeboat"]');
    expect(folder).not.toBeNull();
    expect(folder?.querySelector('[data-stamp]')).not.toBeNull();
  });

  test('the Ripper\'s file 18: the menu is outside the file, and its first option can be chosen', () => {
    const ripper = jackTheRipper;
    const file18 = ripper.evidence[17].id;
    localStorage.setItem(`histor:desk-guide-off:${ripper.id}`, '1');
    localStorage.setItem(`histor:desk-hints:${ripper.id}`, '1');
    window.history.pushState({}, '', `/case/${ripper.id}/files/${file18}`);
    render(<App />);
    fireEvent.click(button());
    // Not inside the folder or the dialog, whose overflow could cut it off.
    expect(menu().parentElement).toBe(document.body);
    expect(menu().closest('[data-file="folder"], [role="dialog"]')).toBeNull();
    const first = screen.getByRole('menuitemradio', { name: 'A local man nobody noticed' });
    fireEvent.pointerDown(first);
    fireEvent.click(first);
    expect(JSON.parse(localStorage.getItem(`histor:case:${ripper.id}`)!).pins[file18]).toBe('t-local');
  });

  test('a file that is not pinned has no "Back to the floor"', () => {
    openFile('e-sword');
    fireEvent.click(button());
    expect(screen.queryByRole('menuitemradio', { name: 'Back to the floor' })).toBeNull();
  });
});

describe('on a phone', () => {
  beforeEach(() => {
    continuePastGate();
    localStorage.clear();
  // The guide opens on every arrival; these tests are about the desk under it.
  localStorage.setItem('histor:desk-guide-off:mary-celeste', '1');
    localStorage.setItem(`histor:desk-hints:${CASE.id}`, '1');
    stubMatchMedia();
  });
  afterEach(() => {
    resetPhoneGate();
    cleanup();
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
  });

  test('the menu is the one it was: the theories and "None of them", with no "Back to the floor"', () => {
    localStorage.setItem(KEY, JSON.stringify({ opened: ['e-lifeboat'], pins: { 'e-lifeboat': CASE.theories[0].id }, verdict: null }));
    window.history.pushState({}, '', `${BASE}/files/e-lifeboat`);
    render(<App />);
    fireEvent.click(button());
    const labels = within(menu()).getAllByRole('menuitemradio').map(item => item.textContent!.replace('✓', ''));
    expect(labels).toEqual([...CASE.theories.map(theory => theory.title), 'None of them']);
  });
});
