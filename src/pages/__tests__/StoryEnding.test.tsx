// @vitest-environment jsdom
// src/pages/__tests__/StoryEnding.test.tsx
// The whole ending of the story, in both modes. The page has a real layout here (jsdom has none): five chapters, then
// the question screen, and the page settles shorter after the story has mounted, as it does when the fonts arrive.
// Scrolling past chapter 5 shows the question screen with its line and "Continue"; scrolling further never opens the
// closing modal; "Continue" does; its "OPEN THE CASE FILES" leads to the desk.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { registry } from '@/cases';
import { narrator } from '@/lib/sound';
import { VOICE_LIBRARY } from '@/lib/voice-library';
import Case from '@/pages/Case';
import { enterCase } from '@/test/hook-screen';
import { stubMatchMedia } from '@/test/match-media';
import type { RegistryEntry } from '@/types/case';

vi.setConfig({ testTimeout: 15_000 });

type OpenEntry = Extract<RegistryEntry, { sealed: false }>;
const entry = registry.find((item): item is OpenEntry => !item.sealed) as OpenEntry;

const VIEW = 800;
/** A chapter's height: as first laid out, and once the page has settled. */
const layout = { chapter: 2400 };
let scrollY = 0;
const pageHeight = () => entry.data.story.length * layout.chapter + VIEW;

/** Where an element sits on the page, from the chapter (or the question screen) it belongs to. */
function boxOf(element: Element): { top: number; height: number } | null {
  const own = (element as HTMLElement).dataset?.story;
  if (own === 'chapter') {
    return { top: Number((element as HTMLElement).dataset.index) * layout.chapter, height: layout.chapter };
  }
  if (element.closest('[data-story="question-screen"]') !== null) {
    return { top: entry.data.story.length * layout.chapter, height: VIEW };
  }
  const chapter = element.closest<HTMLElement>('[data-story="chapter"]');
  return chapter === null ? null : { top: Number(chapter.dataset.index) * layout.chapter + 300, height: 100 };
}

const resizeObservers: ResizeObserverCallback[] = [];
const original = Element.prototype.getBoundingClientRect;

function scrollTo(y: number) {
  act(() => {
    scrollY = Math.max(0, Math.min(pageHeight() - VIEW, y));
    window.dispatchEvent(new Event('scroll'));
    ScrollTrigger.update();
  });
}

function finishAll() {
  act(() => {
    gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1));
  });
}

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

beforeEach(() => {
  localStorage.clear();
  stubMatchMedia();
  layout.chapter = 2400;
  scrollY = 0;
  resizeObservers.length = 0;
  Object.defineProperty(window, 'innerHeight', { value: VIEW, configurable: true });
  Object.defineProperty(window, 'pageYOffset', { get: () => scrollY, configurable: true });
  Object.defineProperty(window, 'scrollY', { get: () => scrollY, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', { get: pageHeight, configurable: true });
  Object.defineProperty(document.documentElement, 'clientHeight', { get: () => VIEW, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollTop', {
    get: () => scrollY,
    set: (y: number) => (scrollY = y),
    configurable: true,
  });
  vi.spyOn(window, 'scrollTo').mockImplementation(((x: number | ScrollToOptions, y?: number) => {
    scrollY = typeof x === 'object' ? (x.top ?? scrollY) : (y ?? scrollY);
  }) as typeof window.scrollTo);
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const box = boxOf(this);
    if (box === null) {
      return original.call(this);
    }
    const top = box.top - scrollY;
    return { top, bottom: top + box.height, height: box.height, left: 0, right: 1200, width: 1200, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resizeObservers.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = original;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each([
  ['Play the story', true],
  ['Read at my own pace', false],
] as const)('the ending of the story: %s', (choice, playing) => {
  test('past chapter 5: the question and Continue; scrolling never opens the modal; Continue does; then the desk', async () => {
    const clip = VOICE_LIBRARY[entry.id]?.question ?? null;
    expect(clip).not.toBeNull();
    // The narrator: every clip keeps speaking until the test ends it.
    const endings = new Map<string, () => void>();
    vi.spyOn(narrator, 'play').mockImplementation(src => new Promise<void>(resolve => endings.set(src, resolve)));
    vi.spyOn(narrator, 'current').mockImplementation(src => (endings.has(src) ? Promise.resolve() : null));

    render(
      <MemoryRouter initialEntries={[`/case/${entry.id}`]}>
        <Where />
        <Routes>
          <Route path="/case/:id" element={<Case />} />
          <Route path="/case/:id/files" element={<p>the desk</p>} />
        </Routes>
      </MemoryRouter>
    );
    enterCase(choice);

    // The page settles shorter once the story is up (the fonts arriving), and the story is told it changed size.
    act(() => {
      layout.chapter = 2000;
      resizeObservers.forEach(callback => callback([], {} as ResizeObserver));
    });
    finishAll();

    const story = screen.getByRole('region', { name: 'The story' });
    const question = story.querySelector('[data-story="question-screen"]') as HTMLElement;
    const phrases = () => [...question.querySelectorAll<HTMLElement>('[data-story="phrase"]')];
    const continueButton = () => question.querySelector<HTMLElement>('[data-story="question-continue"]') as HTMLElement;
    const modal = () => document.querySelector('[role="dialog"][aria-modal="true"]');
    const visible = (element: HTMLElement) => element.style.opacity !== '0' && !element.className.includes('opacity-0');

    // Chapter 5 on screen: the question has not come yet.
    scrollTo((entry.data.story.length - 1) * layout.chapter + 300);
    finishAll();
    expect(phrases().some(visible)).toBe(false);

    // Past the end of chapter 5: the question screen, its line, and Continue.
    scrollTo(pageHeight());
    finishAll();
    expect(phrases().map(phrase => phrase.textContent).join(' ')).toBe(entry.data.centralQuestion);
    expect(phrases().every(visible)).toBe(true);
    expect(visible(continueButton())).toBe(true);
    expect(continueButton().tabIndex).toBe(0);
    if (playing) {
      // "Play the story" reads the question aloud; Continue fills with the clip and is full once it ends.
      expect(narrator.play).toHaveBeenCalledWith(clip);
      await act(async () => endings.get(clip as string)?.());
    } else {
      expect(narrator.play).not.toHaveBeenCalledWith(clip);
    }
    finishAll();
    expect(continueButton().dataset.ready).toBe('true');

    // Scrolling further, by wheel, key or swipe, never opens the closing modal.
    act(() => {
      fireEvent.wheel(window, { deltaY: 600 });
      fireEvent.keyDown(window, { key: 'PageDown' });
      fireEvent.touchStart(window, { touches: [{ clientY: 500 }] });
      fireEvent.touchMove(window, { touches: [{ clientY: 100 }] });
    });
    scrollTo(pageHeight() + 1000);
    finishAll();
    expect(modal()).toBeNull();

    // Continue opens it; its button leads to the desk.
    fireEvent.click(continueButton());
    expect(modal()).not.toBeNull();
    const open = document.querySelector<HTMLElement>('[data-fork="investigate"]') as HTMLElement;
    expect(open.textContent).toMatch(/open the case files/i);
    fireEvent.click(open);
    finishAll();
    await act(async () => undefined);
    finishAll();
    expect(screen.getByTestId('where').textContent).toBe(`/case/${entry.id}/files`);
  });
});
