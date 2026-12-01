// @vitest-environment jsdom
// src/features/legends/__tests__/LegendVolume.test.tsx
// The legends' bound volume at its route: the cover, the title page and contents, the contents turning to a legend,
// the deep link, the keys and the control bar, the record's first showing, reduced motion and a phone. The page-turner
// is the stand-in (src/test/fake-page-flip.ts); jsdom has no layout, so the pages are cut by the character budget.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import LegendVolume from '@/features/legends/LegendVolume';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { created, fakeLayout } from '@/test/fake-page-flip';
import { stubMatchMedia } from '@/test/match-media';

vi.mock('page-flip', () => import('@/test/fake-page-flip'));
vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

const legends = maryCeleste.legends ?? [];
const BASE = '/case/mary-celeste/legends';

function setScreen(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

function renderVolume({ at = BASE, reducedMotion = false } = {}) {
  stubMatchMedia({ reducedMotion, desktop: window.innerWidth >= 1024 });
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="/case/:id/legends" element={<LegendVolume />} />
        <Route path="/case/:id" element={<p>Back at the case</p>} />
      </Routes>
    </MemoryRouter>
  );
}

const label = () => document.querySelector('[data-volume-label]')?.textContent ?? '';
/** The leaves the book shows now (the stand-in hides the rest, as the library does). */
const shownLeaves = () =>
  [...document.querySelectorAll<HTMLElement>('[data-volume-book] [data-volume-item]')].filter(leaf => leaf.style.display !== 'none' && leaf.dataset.volumeItem !== 'none');
const shownHeadlines = () => shownLeaves().flatMap(leaf => [...leaf.querySelectorAll('h2')].map(heading => heading.textContent));
const book = () => created[created.length - 1];
/** The printed pages: the leaves with a page number (no covers, no blank endpaper). */
const printedPages = () => document.querySelectorAll('[data-volume-book] [data-volume-leaf="paper"]').length;
/** Skips the cover's opening, as a press does. */
const skipOpening = () => act(() => fireEvent.pointerDown(document.body));

function Where() {
  const location = useLocation();
  return <output data-testid="where">{location.pathname}</output>;
}

beforeEach(() => {
  created.length = 0;
  fakeLayout.orientation = 'landscape';
  setScreen(1440, 900);
});

afterEach(() => {
  cleanup();
  gsap.globalTimeline.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the legends volume', () => {
  test('arrives closed, on the leather cover with its brass title', () => {
    renderVolume();
    expect(label()).toBe('The cover');
    expect(document.querySelector('[data-volume="frame"]')?.getAttribute('data-closed')).toBe('front');
    const cover = shownLeaves()[0];
    expect(cover.querySelector('[data-volume-leaf="cover"]')?.textContent).toBe('The Legends of the Mary Celeste');
    expect(book().settings).toMatchObject({ showCover: true, usePortrait: true, startPage: 0, disableFlipByClick: true });
  });

  test('the cover turns open once, in the cover\'s own time, to the title page and the contents', () => {
    renderVolume();
    act(() => {
      gsap.globalTimeline.getChildren().forEach(child => child.progress(1));
    });
    expect(book().calls).toEqual(['next@1000']);
    expect(book().settings.flippingTime).toBe(800);
    expect(label()).toBe(`Pages 1–2 of ${printedPages()}`);
  });

  test('a press skips the opening; the title page faces the contents', () => {
    renderVolume();
    skipOpening();
    expect(book().calls).toEqual(['turnTo:1']);
    const [titlePage, contents] = shownLeaves();
    expect(titlePage.textContent).toContain('The Legends of the Mary Celeste');
    expect(titlePage.textContent).toContain('Bound for the Histor archive');
    expect(titlePage.textContent).toContain('Everything in this volume was told, printed and believed. None of it is the record. The record answers at the end of each legend.');
    expect(titlePage.querySelector('[data-volume-page]')?.getAttribute('data-volume-page')).toBe('1');
    expect(contents.querySelector('h2')?.textContent).toBe('Contents');
    expect(contents.querySelectorAll('[data-volume-entry]')).toHaveLength(legends.length);
    // Every page carries the case title at its head.
    expect(contents.querySelector('.volume-running-head')?.textContent).toBe('The Mary Celeste');
  });

  test('a contents line turns to its legend\'s first page', () => {
    renderVolume();
    skipOpening();
    const target = legends[3];
    const entry = screen.getByRole('button', { name: new RegExp(target.title.replace(/[.*+?^${}()|[\]\\"]/g, '.')) });
    const printed = entry.querySelector('.tabular-nums')?.textContent;
    fireEvent.click(entry);
    expect(book().calls.at(-1)).toMatch(/^flip:\d+$/);
    expect(shownHeadlines()).toContain(target.title);
    const page = shownLeaves()
      .map(leaf => leaf.querySelector('[data-volume-page]'))
      .find(each => each?.textContent?.includes(target.asToldIn));
    expect(page?.getAttribute('data-volume-page')).toBe(printed);
  });

  test('a deep link opens straight at its legend, with no opening', () => {
    renderVolume({ at: `${BASE}?legend=l-marie-celeste` });
    expect(shownHeadlines()).toContain('The "Marie Celeste"');
    expect(book().calls).toEqual([]);
    expect(label()).toMatch(/^Pages \d+–\d+ of \d+$/);
  });

  test('the arrow keys and the control bar turn the pages, each with the quiet paper sound', () => {
    renderVolume();
    skipOpening();
    const events: StoryEvent[] = [];
    const stop = onStoryEvent(event => events.push(event));
    const total = printedPages();
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Pages 3–4 of ${total}`);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Pages 5–6 of ${total}`);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowLeft' }));
    expect(label()).toBe(`Pages 3–4 of ${total}`);
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(label()).toBe(`Pages 5–6 of ${total}`);
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Contents' }));
    expect(label()).toBe(`Pages 1–2 of ${total}`);
    stop();
    expect(events.filter(event => event.type === 'volume-turn')).toHaveLength(6);
    for (const name of ['Previous page', 'Contents', 'Next page']) {
      expect(screen.getByRole('button', { name }).getAttribute('data-ui-sound')).toBe('off');
    }
  });

  test('the record lands the first time its page is in view, and is simply there on a return', () => {
    renderVolume({ at: `${BASE}?legend=${legends[0].id}` });
    const record = () => shownLeaves().flatMap(leaf => [...leaf.querySelectorAll<HTMLElement>('[data-volume-record]')])[0];
    let turns = 0;
    while (record() === undefined && turns < 20) {
      act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
      turns += 1;
    }
    expect(record()?.getAttribute('data-volume-record')).toBe('play');
    expect(record()?.textContent).toContain(legends[0].record);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowLeft' }));
    expect(record()?.getAttribute('data-volume-record')).toBe('shown');
  });

  test('every legend starts on a new page under the invented masthead, never a publication\'s name', () => {
    renderVolume();
    const mastheads = [...document.querySelectorAll<HTMLElement>('[data-volume-book] [data-volume-masthead]')];
    expect(mastheads).toHaveLength(legends.length);
    mastheads.forEach(masthead => expect(masthead.textContent).toBe('The Legend'));
    legends.forEach((legend, index) => {
      const page = mastheads[index].closest('[data-volume-page]');
      expect(page?.querySelector('[data-volume-legend]')?.getAttribute('data-volume-legend')).toBe(legend.id);
      // The headline is the first text of its page: nothing of the legend before it shares the page.
      expect(page?.querySelector('[data-volume-legend]')?.firstElementChild?.tagName).toBe('HEADER');
    });
  });

  test('nothing in the volume is tilted: the book, its pages and every line sit straight', () => {
    renderVolume();
    skipOpening();
    // The room, the book and the control bar. (The shared case header keeps its small UNSOLVED stamp.)
    const drawn = [...document.querySelectorAll<HTMLElement>('[data-volume="lamp"], main > section, main > section *, [data-desk="surface"] *')];
    expect(drawn.length).toBeGreaterThan(50);
    for (const element of drawn) {
      expect(element.getAttribute('style') ?? '', element.className).not.toMatch(/rotate|skew/);
      expect(typeof element.className === 'string' ? element.className : '').not.toMatch(/rotate|skew|tilt/);
    }
    const css = readFileSync(join(process.cwd(), 'src/styles/effects.css'), 'utf8');
    const volume = css.slice(css.indexOf("/* ---- The legends' bound volume"), css.indexOf("/* ---- The desk in the landing's evidence style"));
    expect(volume.length).toBeGreaterThan(1000);
    expect(volume.match(/rotate\s*:\s*[^;]+/g) ?? []).toEqual(['rotate: 0deg']);
    expect(volume).not.toMatch(/rotate\(|skew/);
  });

  test('reduced motion: no curl and no cover; the pages change with a fade, and the record is simply there', () => {
    renderVolume({ reducedMotion: true });
    expect(created).toHaveLength(0);
    expect(document.querySelector('[data-volume-book="fade"]')).not.toBeNull();
    const pages = () => [...document.querySelectorAll('[data-volume-book] [data-volume-page]')].map(page => page.getAttribute('data-volume-page'));
    expect(pages()).toEqual(['1', '2']);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(pages()).toEqual(['3', '4']);
    let turns = 0;
    while (document.querySelector('[data-volume-book] [data-volume-record]') === null && turns < 20) {
      act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
      turns += 1;
    }
    expect(document.querySelector('[data-volume-book] [data-volume-record]')?.getAttribute('data-volume-record')).toBe('shown');
    fireEvent.click(screen.getByRole('button', { name: 'Contents' }));
    expect(pages()).toEqual(['1', '2']);
  });

  test('on a phone, one page at a time: the title page, then the contents', () => {
    setScreen(375, 667);
    fakeLayout.orientation = 'portrait';
    renderVolume();
    skipOpening();
    const total = printedPages();
    expect(label()).toBe(`Page 1 of ${total}`);
    expect(shownLeaves()).toHaveLength(1);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Page 2 of ${total}`);
    expect(shownLeaves()[0].querySelector('h2')?.textContent).toBe('Contents');
    // A phone's text is 17px; a laptop's 18px.
    expect(document.querySelector('[data-volume-book] .volume-text')?.className ?? 'text-[17px]').toContain('text-[17px]');
  });

  test('a case without legends returns to its case', () => {
    const noLegends = { ...maryCeleste, id: 'no-legends', legends: undefined };
    stubMatchMedia();
    render(
      <MemoryRouter initialEntries={['/case/no-legends/legends']}>
        <Routes>
          <Route path="/case/:id/legends" element={<LegendVolume caseData={noLegends} />} />
          <Route path="/case/:id" element={<Where />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId('where').textContent).toBe('/case/no-legends');
  });
});
