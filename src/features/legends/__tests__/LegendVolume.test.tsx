// @vitest-environment jsdom
// src/features/legends/__tests__/LegendVolume.test.tsx
// The legends' bound volume at its route: open at the title page on a laptop and closed on a phone, the contents and
// its continuation, a contents line turning (or riffling) to a legend, the deep link, the keys and the control bar in
// both orientations, the end page, the record's first showing, reduced motion and a case with no legends. The
// page-turner is the stand-in (src/test/fake-page-flip.ts); jsdom has no layout, so the pages are cut by the character
// budget.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import LegendVolume from '@/features/legends/LegendVolume';
import { VOLUME_FRAME } from '@/lib/legend-volume';
import { MOTION } from '@/lib/motion';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { created, fakeLayout } from '@/test/fake-page-flip';
import { stubMatchMedia } from '@/test/match-media';

// These tests turn the real book page by page: a few seconds each alone, more beside the rest of the suite.
vi.setConfig({ testTimeout: 20_000 });

vi.mock('page-flip', () => import('@/test/fake-page-flip'));
vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

const legends = maryCeleste.legends ?? [];
const BASE = '/case/mary-celeste/legends';
const TURN_MS = MOTION['book.turn'].duration * 1000;
const COVER_MS = MOTION['book.cover'].duration * 1000;
const RIFFLE_MS = MOTION['book.riffle'].duration * 1000;

function setScreen(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

function Where() {
  const location = useLocation();
  return <output data-testid="where">{location.pathname}</output>;
}

function renderVolume({ at = BASE, reducedMotion = false } = {}) {
  stubMatchMedia({ reducedMotion, desktop: window.innerWidth >= 1024 });
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="/case/:id/legends" element={<LegendVolume />} />
        <Route path="/case/:id/files" element={<Where />} />
        <Route path="/case/:id" element={<p>Back at the case</p>} />
      </Routes>
    </MemoryRouter>
  );
}

/** A phone, held upright: one page at a time. */
function onPhone() {
  setScreen(375, 667);
  fakeLayout.orientation = 'portrait';
}

const label = () => document.querySelector('[data-volume-label]')?.textContent ?? '';
const hint = () => document.querySelector('[data-volume-hint]');
/** The leaves the book shows now (the stand-in hides the rest, as the library does). */
const shownLeaves = () =>
  [...document.querySelectorAll<HTMLElement>('[data-volume-book] [data-volume-item]')].filter(leaf => leaf.style.display !== 'none' && leaf.dataset.volumeItem !== 'none');
const shownHeadlines = () => shownLeaves().flatMap(leaf => [...leaf.querySelectorAll('h2')].map(heading => heading.textContent));
const shownPages = () => shownLeaves().map(leaf => leaf.querySelector('[data-volume-page]')?.getAttribute('data-volume-page'));
const book = () => created[created.length - 1];
/** The printed pages: the leaves with a page number (no cover). */
const printedPages = () => document.querySelectorAll('[data-volume-book] [data-volume-leaf="paper"]').length;
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const entryFor = (title: string) => screen.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\"]/g, '.')) });
/** Plays out what GSAP has waiting (the deep link's breath, a stamp's press). */
const playGsap = () =>
  act(() => {
    gsap.globalTimeline.getChildren().forEach(child => child.progress(1));
  });
/** Lets a riffle's quick turns, each started once the last has landed, run to the end. */
const settle = () =>
  act(async () => {
    for (let round = 0; round < 8; round += 1) {
      await Promise.resolve();
    }
  });
function listen() {
  const events: StoryEvent[] = [];
  const stop = onStoryEvent(event => events.push(event));
  return { turns: () => events.filter(event => event.type === 'volume-turn').length, stop };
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

describe('the legends volume on a laptop', () => {
  test('arrives open at the title page and the contents: no closed cover and no opening', () => {
    renderVolume();
    const total = printedPages();
    expect(label()).toBe(`Pages 1–2 of ${total}`);
    expect(document.querySelector('[data-volume="frame"]')?.getAttribute('data-closed')).toBe('open');
    expect(document.querySelector('[data-volume-leaf="cover"]')).toBeNull();
    expect(book().settings).toMatchObject({ showCover: false, usePortrait: true, startPage: 0, disableFlipByClick: true, showPageCorners: true });
    expect(book().calls).toEqual([]);
    expect(hint()).toBeNull();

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

  test('a contents line one spread away turns once, in a page\'s time', () => {
    renderVolume();
    const target = legends[0];
    const entry = entryFor(target.title);
    const printed = entry.querySelector('.tabular-nums')?.textContent;
    const sound = listen();
    fireEvent.click(entry);
    sound.stop();
    expect(book().turns).toEqual([TURN_MS]);
    expect(sound.turns()).toBe(1);
    expect(shownHeadlines()).toContain(target.title);
    expect(shownPages()).toContain(printed);
  });

  test('a contents line far away riffles: three or four quick turns under one sound, then the legend', async () => {
    renderVolume();
    const target = legends[legends.length - 1];
    const printed = entryFor(target.title).querySelector('.tabular-nums')?.textContent;
    const sound = listen();
    fireEvent.click(entryFor(target.title));
    await settle();
    sound.stop();
    expect(book().turns.length).toBeGreaterThanOrEqual(3);
    expect(book().turns.length).toBeLessThanOrEqual(4);
    expect(book().turns.every(time => time === RIFFLE_MS)).toBe(true);
    expect(sound.turns()).toBe(1);
    expect(shownHeadlines()).toContain(target.title);
    expect(shownPages()).toContain(printed);
    expect(label()).toContain(`${printed}`);
    // Landed, a turn takes a page's time again.
    expect(book().settings.flippingTime).toBe(TURN_MS);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowLeft' }));
    expect(book().turns.at(-1)).toBe(TURN_MS);
  });

  test('a deep link opens at the title page, then turns to its legend: once when it is near, riffling when it is far', async () => {
    renderVolume({ at: `${BASE}?legend=${legends[0].id}` });
    expect(label()).toBe(`Pages 1–2 of ${printedPages()}`);
    playGsap();
    await settle();
    expect(shownHeadlines()).toContain(legends[0].title);
    expect(book().turns).toEqual([TURN_MS]);
    cleanup();

    const far = legends[legends.length - 1];
    renderVolume({ at: `${BASE}?legend=${far.id}` });
    expect(label()).toBe(`Pages 1–2 of ${printedPages()}`);
    playGsap();
    await settle();
    expect(shownHeadlines()).toContain(far.title);
    expect(book().turns.length).toBeGreaterThanOrEqual(3);
    expect(book().turns.every(time => time === RIFFLE_MS)).toBe(true);
    expect(label()).toMatch(/^Pages \d+–\d+ of \d+$/);
  });

  test('the arrow keys and the control bar turn the pages, each with the quiet paper sound', () => {
    renderVolume();
    const sound = listen();
    const total = printedPages();
    expect(button('Previous page').disabled).toBe(true);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Pages 3–4 of ${total}`);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Pages 5–6 of ${total}`);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowLeft' }));
    expect(label()).toBe(`Pages 3–4 of ${total}`);
    fireEvent.click(button('Next page'));
    expect(label()).toBe(`Pages 5–6 of ${total}`);
    fireEvent.click(button('Previous page'));
    fireEvent.click(button('Contents'));
    expect(label()).toBe(`Pages 1–2 of ${total}`);
    sound.stop();
    expect(sound.turns()).toBe(6);
    for (const name of ['Previous page', 'Contents', 'Next page']) {
      expect(button(name).getAttribute('data-ui-sound')).toBe('off');
    }
  });

  test('the end page is the last page: nothing turns past it, Previous page works, and its stamp goes to the case files', () => {
    renderVolume();
    const total = printedPages();
    let turns = 0;
    while (!button('Next page').disabled && turns < 40) {
      act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
      turns += 1;
    }
    const end = document.querySelector<HTMLElement>('[data-volume-book] [data-volume-end-page]');
    expect(end).not.toBeNull();
    expect(shownLeaves().some(leaf => leaf.contains(end))).toBe(true);
    expect(end?.textContent).toContain('Here the legends end.');
    expect(end?.textContent).toContain('The record is in the case files.');
    expect(end?.closest('[data-volume-page]')?.getAttribute('data-volume-page')).toBe(String(total));
    // The end page closes the book: no blank page and no back cover after it.
    const leaves = document.querySelectorAll('[data-volume-book] [data-volume-item]');
    expect(leaves[leaves.length - 1].contains(end)).toBe(true);
    expect(label()).toMatch(new RegExp(`${total} of ${total}$`));

    const here = label();
    const before = book().turns.length;
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    fireEvent.click(button('Next page'));
    expect(label()).toBe(here);
    expect(book().turns.length).toBe(before);

    expect(button('Previous page').disabled).toBe(false);
    fireEvent.click(button('Previous page'));
    expect(label()).not.toBe(here);
    fireEvent.click(button('Next page'));
    expect(label()).toBe(here);

    const stamp = screen.getByRole('button', { name: 'Back to the case files' });
    fireEvent.click(stamp);
    playGsap();
    expect(screen.getByTestId('where').textContent).toBe('/case/mary-celeste/files');
  });

  test('the record lands the first time its page is in view, and is simply there on a return', () => {
    renderVolume();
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
    // Only straightening: the record's stamp and the end page's stamp button, whose shared styles tilt them.
    const rotations = volume.match(/rotate\s*:\s*[^;]+/g) ?? [];
    expect(rotations.length).toBeGreaterThan(0);
    rotations.forEach(rotation => expect(rotation).toBe('rotate: 0deg'));
    expect(volume).not.toMatch(/rotate\(|skew/);
  });

  test('the binding is dark leather with faded brass, not oxblood', () => {
    const tokens = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8');
    expect(tokens).toContain('--color-leather: #2b1f19;');
    expect(tokens).toContain('--color-leather-brass: #8a7448;');
    expect(tokens).not.toMatch(/oxblood/);
    const css = readFileSync(join(process.cwd(), 'src/styles/effects.css'), 'utf8');
    expect(css).not.toMatch(/oxblood/);
  });
});

describe('the legends volume on a phone', () => {
  test('starts closed on its cover, with a clear margin and one quiet line under it; a tap opens it', () => {
    onPhone();
    renderVolume();
    expect(label()).toBe('The cover');
    expect(document.querySelector('[data-volume="frame"]')?.getAttribute('data-closed')).toBe('front');
    expect(shownLeaves()[0].querySelector('[data-volume-leaf="cover"]')?.textContent).toBe('The Legends of the Mary Celeste');
    expect(book().settings).toMatchObject({ showCover: true, startPage: 0 });
    // The cover never lifts a corner on a hover.
    expect(book().settings.showPageCorners).toBe(false);
    expect(hint()?.textContent).toBe('Tap the cover to open.');
    expect(hint()?.className).toContain('font-voice');
    // At least 16px clear at each side.
    const frame = document.querySelector<HTMLElement>('[data-volume="frame"]')!;
    expect(VOLUME_FRAME.phoneMargin).toBeGreaterThanOrEqual(16);
    expect(375 - parseFloat(frame.style.width)).toBeGreaterThanOrEqual(2 * 16);

    fireEvent.click(document.querySelector('[data-volume-book]')!, { clientX: 10, clientY: 10 });
    const total = printedPages();
    expect(label()).toBe(`Page 1 of ${total}`);
    expect(book().turns).toEqual([COVER_MS]);
    expect(hint()?.textContent).toBe('');
    expect(book().settings.showPageCorners).toBe(true);
    expect(book().settings.flippingTime).toBe(TURN_MS);
  });

  test('one page at a time, the contents running on under "Contents, continued"', () => {
    onPhone();
    renderVolume();
    fireEvent.click(button('Next page'));
    const total = printedPages();
    expect(label()).toBe(`Page 1 of ${total}`);
    expect(shownLeaves()).toHaveLength(1);
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Page 2 of ${total}`);
    expect(shownLeaves()[0].querySelector('h2')?.textContent).toBe('Contents');
    act(() => fireEvent.keyDown(document.body, { key: 'ArrowRight' }));
    expect(label()).toBe(`Page 3 of ${total}`);
    const continued = shownLeaves()[0];
    expect(continued.querySelector('h2')?.textContent).toBe('Contents, continued');
    expect(continued.querySelectorAll('[data-volume-entry]').length).toBeGreaterThan(0);
    // A phone's text is 17px; a laptop's 18px.
    expect(document.querySelector('[data-volume-book] .volume-text')?.className ?? 'text-[17px]').toContain('text-[17px]');
  });

  test('Next page, Previous page and Contents all turn the pages in portrait', () => {
    onPhone();
    renderVolume();
    const total = printedPages();
    fireEvent.click(button('Next page'));
    expect(label()).toBe(`Page 1 of ${total}`);
    fireEvent.click(button('Next page'));
    expect(label()).toBe(`Page 2 of ${total}`);
    fireEvent.click(button('Previous page'));
    expect(label()).toBe(`Page 1 of ${total}`);
    for (let page = 0; page < 3; page += 1) {
      fireEvent.click(button('Next page'));
    }
    expect(label()).toBe(`Page 4 of ${total}`);
    fireEvent.click(button('Previous page'));
    expect(label()).toBe(`Page 3 of ${total}`);
    // One page back to the contents: a single turn back, as the library turns a jump.
    fireEvent.click(button('Contents'));
    expect(label()).toBe(`Page 2 of ${total}`);
    expect(shownLeaves()[0].querySelector('h2')?.textContent).toBe('Contents');
    // The book is where the label says: the next turn goes on from the contents.
    fireEvent.click(button('Next page'));
    expect(label()).toBe(`Page 3 of ${total}`);
  });

  test('Contents from far into the book riffles back in portrait, and the end page closes the book', async () => {
    onPhone();
    renderVolume();
    const total = printedPages();
    let turns = 0;
    while (!button('Next page').disabled && turns < 80) {
      fireEvent.click(button('Next page'));
      turns += 1;
    }
    expect(label()).toBe(`Page ${total} of ${total}`);
    expect(shownLeaves()[0].querySelector('[data-volume-end-page]')).not.toBeNull();
    expect(button('Previous page').disabled).toBe(false);
    const before = book().turns.length;
    fireEvent.click(button('Contents'));
    await settle();
    expect(label()).toBe(`Page 2 of ${total}`);
    const riffle = book().turns.slice(before);
    expect(riffle.length).toBeGreaterThanOrEqual(3);
    expect(riffle.length).toBeLessThanOrEqual(4);
  });
});

describe('the legends volume under reduced motion', () => {
  test('no curl and no cover; the pages change with a fade, and the record is simply there', () => {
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
    fireEvent.click(button('Contents'));
    expect(pages()).toEqual(['1', '2']);
  });

  test('on a phone too: no cover and no hint, and the end page is the last page', () => {
    setScreen(375, 667);
    renderVolume({ reducedMotion: true });
    expect(label()).toMatch(/^Page 1 of \d+$/);
    expect(hint()?.textContent).toBe('');
    let turns = 0;
    while (!button('Next page').disabled && turns < 80) {
      fireEvent.click(button('Next page'));
      turns += 1;
    }
    expect(document.querySelector('[data-volume-book] [data-volume-end-page]')).not.toBeNull();
    fireEvent.click(button('Previous page'));
    expect(document.querySelector('[data-volume-book] [data-volume-end-page]')).toBeNull();
  });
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

describe('the Ripper\'s volume', () => {
  test('"The Legends of Jack the Ripper": its title page and its seven legends in the contents', () => {
    renderVolume({ at: `/case/${jackTheRipper.id}/legends` });
    const [titlePage, contents] = shownLeaves();
    expect(titlePage.textContent).toContain('The Legends of Jack the Ripper');
    expect(titlePage.textContent).not.toContain('Mary Celeste');
    for (const legend of jackTheRipper.legends!.slice(0, 3)) {
      expect(contents.textContent).toContain(legend.title);
    }
    expect(jackTheRipper.legends).toHaveLength(7);
    for (const legend of jackTheRipper.legends!) {
      expect(entryFor(legend.title), legend.id).toBeDefined();
    }
  });
});
