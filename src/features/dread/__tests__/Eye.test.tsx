// @vitest-environment jsdom
// src/features/dread/__tests__/Eye.test.tsx
// The ghost: after 30s of activity, then every 60 to 90s on the story and 30 to 60s on the desk, for 3 to 5s, peeking
// from a random edge where no modal is up; with its sound; never under reduced motion. The legends room's ghost: after
// about 45s of activity there, then every 60 to 90s, only from the left or right edge and never over the book, with a
// quieter sound. Never on the report. The case data's eyeZones are still validated.
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import EyeWatcher from '@/features/dread/EyeWatcher';
import gsap from 'gsap';
import { setStoryReading } from '@/lib/story-reading';
import { EYE, LEGENDS_EYE, boxIsClear, eyeDue, faceForced, eyePlacement, legendsPlacement, nextEyeAt, slideFrom, type ScreenBox } from '@/lib/eye-watch';
import { FACE_LOOKS, FACE_VARIANT } from '@/lib/face-looks';
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';
import { MIX, SAMPLES } from '@/lib/sound/levels';
import { freshMemory, soundFor } from '@/lib/sound/sound-map';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { validateCase } from '@/lib/validate-case';
import { stubMatchMedia } from '@/test/match-media';
import type { Case } from '@/types/case';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

/** Nothing under any place at an edge but the page itself, on a case page. */
function clearScreen() {
  window.history.pushState({}, '', '/case/mary-celeste/files');
  const page = document.createElement('div');
  document.body.append(page);
  (document as unknown as { elementsFromPoint: () => Element[] }).elementsFromPoint = () => [page];
}
/** Seconds of activity: a pointer moving every second. */
function beActive(seconds: number) {
  for (let i = 0; i < seconds; i += 1) {
    window.dispatchEvent(new Event('pointermove'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
  }
}

describe('when', () => {
  test('the gaps: 60 to 90s on the story, 30 to 60s on the desk, doubled on a phone', () => {
    expect(eyeDue(EYE.firstAfter - 1, 0)).toBe(false);
    expect(eyeDue(EYE.firstAfter, 0)).toBe(true);
    for (let i = 0; i < 50; i += 1) {
      const story = nextEyeAt(100);
      expect(story).toBeGreaterThanOrEqual(160);
      expect(story).toBeLessThanOrEqual(190);
      const desk = nextEyeAt(100, Math.random, true);
      expect(desk).toBeGreaterThanOrEqual(130);
      expect(desk).toBeLessThanOrEqual(160);
      const phone = nextEyeAt(100, Math.random, true, true);
      expect(phone).toBeGreaterThanOrEqual(160);
      expect(phone).toBeLessThanOrEqual(220);
    }
    expect(eyeDue(150, nextEyeAt(100, () => 0))).toBe(false);
  });

  test('never while the story reads itself or a narration clip plays', () => {
    stubMatchMedia();
    clearScreen();
    window.history.pushState({}, '', '/case/mary-celeste');
    setStoryReading(true);
    render(<EyeWatcher />);
    beActive(EYE.firstAfter + 5);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    setStoryReading(false);
    beActive(2);
    expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
  });

  test('never over text or a control', () => {
    const text = document.createElement('p');
    text.textContent = 'Something to read';
    const button = document.createElement('button');
    const empty = document.createElement('div');
    const box = new DOMRect(0, 0, 100, 50);
    vi.stubGlobal('document', Object.assign(document, { elementsFromPoint: () => [empty] }));
    expect(boxIsClear(box, () => false)).toBe(true);
    (document as unknown as { elementsFromPoint: () => Element[] }).elementsFromPoint = () => [empty, text];
    expect(boxIsClear(box, () => false)).toBe(false);
    (document as unknown as { elementsFromPoint: () => Element[] }).elementsFromPoint = () => [button];
    expect(boxIsClear(box, () => false)).toBe(false);
  });
});

describe('where', () => {
  test('a random edge, near a corner, always inside the screen', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      const place = eyePlacement({ width: 1440, height: 900 });
      seen.add(place.edge);
      expect(place.left).toBeGreaterThanOrEqual(0);
      expect(place.top).toBeGreaterThanOrEqual(0);
      expect(place.left + EYE.width).toBeLessThanOrEqual(1440);
      expect(place.top + EYE.height).toBeLessThanOrEqual(900);
    }
    expect([...seen].sort()).toEqual(['bottom', 'left', 'right', 'top']);
    expect(eyePlacement({ width: 1440, height: 900 }, () => 0).edge).toBe('left');
    expect(slideFrom('left').x).toBeLessThan(0);
    expect(slideFrom('bottom').y).toBeGreaterThan(0);
  });
});

describe('the ghost', () => {
  test('the grey sheet picture, 3 to 5 seconds, with its sound, in one of the six looks, its points of light over the holes', () => {
    stubMatchMedia();
    clearScreen();
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    render(<EyeWatcher />);
    beActive(EYE.firstAfter - 2);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    beActive(3);
    const eye = document.querySelector<HTMLElement>('[data-eye-showing]');
    expect(eye).not.toBeNull();
    expect(heard).toContain('eye');
    expect(eye!.getAttribute('aria-hidden')).toBe('true');
    expect(eye!.className).toContain('pointer-events-none');
    expect(['left', 'right', 'top', 'bottom']).toContain(eye!.dataset.eyeEdge);
    // Its box has the peek picture's own proportions.
    expect(eye!.style.width).toBe(`${EYE.width}px`);
    expect(eye!.style.height).toBe(`${EYE.height}px`);
    expect(EYE.width / EYE.height).toBeCloseTo(GHOST_SHEET.peek.crop.width / GHOST_SHEET.peek.crop.height, 6);
    // The sheet's head and shoulders, in one of the six looks, with no CSS filter; never the jump scare's face.
    const ghost = eye!.querySelector<HTMLElement>('[data-ghost="sheet"]')!;
    const look = eye!.querySelector<HTMLElement>('[data-eye-look]')!;
    expect(ghost.dataset.ghostVersion).toBe('peek');
    expect(ghost.querySelector('img')!.getAttribute('src')).toBe(GHOST_SHEET.peek.src);
    expect(FACE_LOOKS.map(each => each.id)).toContain(look.dataset.eyeLook);
    expect(ghost.dataset.ghostLook).toBe(look.dataset.eyeLook);
    expect(look.style.filter).toBe('');
    expect(ghost.querySelectorAll('[data-ghost="gaze"] [data-ghost="point"]')).toHaveLength(2);
    expect(document.querySelector(`img[src="${SCARE_FACE.flash.src}"]`)).toBeNull();
    // In, a stay of 3 to 5 seconds, then out.
    const tweens = gsap.getTweensOf(eye);
    const fadeIn = tweens.find(tween => typeof tween.vars.opacity === 'number' && tween.vars.opacity > 0)!;
    const fadeOut = tweens.find(tween => tween.vars.opacity === 0)!;
    const stay = fadeOut.startTime() - fadeIn.startTime();
    expect(stay).toBeGreaterThanOrEqual(EYE.showFor[0] - 1e-6);
    expect(stay).toBeLessThanOrEqual(EYE.showFor[1] + 1e-6);
    stop();
  });

  test('it never mounts on the results page, even when forced', () => {
    stubMatchMedia();
    clearScreen();
    window.history.pushState({}, '', '/case/mary-celeste/report?face=now');
    render(<EyeWatcher />);
    beActive(EYE.betweenStory[1] + EYE.firstAfter + 6);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });

  test.each(['/case/mary-celeste', '/case/mary-celeste/files'])(
    'the normal schedule mounts it on %s without the flag, with its sound, then again',
    path => {
      stubMatchMedia();
      clearScreen();
      window.history.pushState({}, '', path);
      const heard: StoryEvent['type'][] = [];
      const stop = onStoryEvent(event => heard.push(event.type));
      render(<EyeWatcher />);
      beActive(EYE.firstAfter + 1);
      expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
      expect(heard).toContain('eye');
      // The fade is gsap's own clock: close it as its end would.
      act(() => {
        window.dispatchEvent(new Event('histor:eye-closed'));
      });
      beActive(EYE.betweenStory[1] + EYE.firstAfter + 6);
      expect(heard.filter(type => type === 'eye').length).toBeGreaterThanOrEqual(2);
      stop();
    },
  );

  test('scrolling alone (the story playing itself) counts as activity', () => {
    stubMatchMedia();
    clearScreen();
    render(<EyeWatcher />);
    for (let i = 0; i < EYE.firstAfter + 2; i += 1) {
      window.dispatchEvent(new Event('scroll'));
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
  });

  test('never on the landing page or the credits', () => {
    stubMatchMedia();
    clearScreen();
    window.history.pushState({}, '', '/credits');
    render(<EyeWatcher />);
    beActive(EYE.firstAfter + 30);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });

  test('never while a modal is open, but it may lie over text or a control', () => {
    stubMatchMedia();
    clearScreen();
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    render(<EyeWatcher />);
    beActive(EYE.firstAfter + 30);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    dialog.remove();
    const button = document.createElement('button');
    (document as unknown as { elementsFromPoint: () => Element[] }).elementsFromPoint = () => [button];
    beActive(EYE.firstAfter + 30);
    expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
  });

  test('?face=now forces it at once in development only', () => {
    expect(faceForced('?face=now', true)).toBe(true);
    expect(faceForced('?face=now', false)).toBe(false);
    expect(faceForced('?face=later', true)).toBe(false);
    stubMatchMedia();
    clearScreen();
    window.history.pushState({}, '', `${window.location.pathname}?face=now`);
    render(<EyeWatcher />);
    beActive(2);
    expect(document.querySelector('[data-eye-showing]')).not.toBeNull();
  });

  test('never under reduced motion', () => {
    stubMatchMedia({ reducedMotion: true });
    clearScreen();
    render(<EyeWatcher />);
    beActive(EYE.firstAfter + 130);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });
});

/** The legends room at 1440 by 900: the room under a 56px header, the book in the middle with 185px either side. */
const ROOM: ScreenBox = { left: 0, top: 56, right: 1440, bottom: 900 };
const BOOK: ScreenBox = { left: 185, top: 96, right: 1255, bottom: 860 };

/** The ghost's box, at its largest (its biggest size and its tilt), overlaps the book. */
function overBook(place: { left: number; top: number }, book: ScreenBox): boolean {
  const grow = (EYE.width * (FACE_VARIANT.scale[1] - 1)) / 2;
  return place.left - grow < book.right && place.left + EYE.width + grow > book.left && place.top - grow < book.bottom && place.top + EYE.height + grow > book.top;
}

/** The legends room on the screen: its section, the book's frame inside it, measured as `room` and `book`. */
function legendsRoom(viewport: { width: number; height: number }, room: ScreenBox, book: ScreenBox) {
  window.history.pushState({}, '', '/case/mary-celeste/legends');
  vi.stubGlobal('innerWidth', viewport.width);
  vi.stubGlobal('innerHeight', viewport.height);
  const section = document.createElement('section');
  const frame = document.createElement('div');
  frame.dataset.volume = 'frame';
  section.append(frame);
  document.body.append(section);
  const rect = (box: ScreenBox) => () => ({ ...box, width: box.right - box.left, height: box.bottom - box.top, x: box.left, y: box.top, toJSON: () => ({}) }) as DOMRect;
  section.getBoundingClientRect = rect(room);
  frame.getBoundingClientRect = rect(book);
}

describe('the legends room', () => {
  test('placement: the left or the right edge only, never over the book', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i += 1) {
      const place = legendsPlacement({ width: 1440, height: 900 }, BOOK, ROOM)!;
      expect(place).not.toBeNull();
      seen.add(place.edge);
      expect(overBook(place, BOOK)).toBe(false);
      expect(place.top).toBeGreaterThanOrEqual(ROOM.top);
      expect(place.top + EYE.height).toBeLessThanOrEqual(ROOM.bottom);
    }
    expect([...seen].sort()).toEqual(['left', 'right']);
  });

  test('placement: a narrow margin, it peeks from behind the screen\'s edge, half of it at least, still clear of the book', () => {
    const book = { left: 60, top: 80, right: 964, bottom: 740 };
    for (let i = 0; i < 100; i += 1) {
      const place = legendsPlacement({ width: 1024, height: 768 }, book, { left: 0, top: 56, right: 1024, bottom: 768 })!;
      expect(place).not.toBeNull();
      expect(overBook(place, book)).toBe(false);
      const shown = place.edge === 'left' ? place.left + EYE.width : 1024 - place.left;
      expect(shown).toBeGreaterThanOrEqual(EYE.width * LEGENDS_EYE.minVisible);
    }
  });

  test('placement: no room beside or around the book (a phone), no ghost', () => {
    const phoneBook = { left: 16, top: 64, right: 359, bottom: 600 };
    expect(legendsPlacement({ width: 375, height: 667 }, phoneBook, { left: 0, top: 56, right: 375, bottom: 667 })).toBeNull();
  });

  test('it appears after about 45 seconds of activity there, beside the book, with the quieter breath', () => {
    stubMatchMedia();
    legendsRoom({ width: 1440, height: 900 }, ROOM, BOOK);
    const heard: StoryEvent[] = [];
    const stop = onStoryEvent(event => heard.push(event));
    render(<EyeWatcher />);
    beActive(EYE.firstAfter + 2);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    beActive(LEGENDS_EYE.firstAfter - EYE.firstAfter - 3);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    beActive(2);
    const ghost = document.querySelector<HTMLElement>('[data-eye-showing]')!;
    expect(ghost).not.toBeNull();
    expect(ghost.dataset.eyeRoom).toBe('legends');
    expect(['left', 'right']).toContain(ghost.dataset.eyeEdge);
    expect(overBook({ left: parseFloat(ghost.style.left), top: parseFloat(ghost.style.top) }, BOOK)).toBe(false);
    // The same grey sheet, peeking; never the jump scare's face.
    expect(ghost.querySelector('[data-ghost="sheet"]')?.getAttribute('data-ghost-version')).toBe('peek');
    expect(ghost.querySelector('img')!.getAttribute('src')).toBe(GHOST_SHEET.peek.src);
    expect(document.querySelector(`img[src="${SCARE_FACE.flash.src}"]`)).toBeNull();
    expect(heard).toContainEqual({ type: 'eye', room: 'legends' });
    stop();
  });

  test('then every 60 to 90 seconds of activity', () => {
    stubMatchMedia();
    legendsRoom({ width: 1440, height: 900 }, ROOM, BOOK);
    const heard: StoryEvent[] = [];
    const stop = onStoryEvent(event => heard.push(event));
    render(<EyeWatcher />);
    beActive(LEGENDS_EYE.firstAfter + 1);
    expect(heard.filter(event => event.type === 'eye')).toHaveLength(1);
    act(() => {
      window.dispatchEvent(new Event('histor:eye-closed'));
    });
    beActive(EYE.betweenStory[0] - 2);
    expect(heard.filter(event => event.type === 'eye')).toHaveLength(1);
    beActive(EYE.betweenStory[1] - EYE.betweenStory[0] + 4);
    expect(heard.filter(event => event.type === 'eye')).toHaveLength(2);
    stop();
  });

  test('a phone whose book fills the width: never over the pages, so no ghost', () => {
    stubMatchMedia();
    legendsRoom({ width: 375, height: 667 }, { left: 0, top: 56, right: 375, bottom: 667 }, { left: 16, top: 64, right: 359, bottom: 600 });
    render(<EyeWatcher />);
    beActive(LEGENDS_EYE.firstAfter + 200);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });

  test('the gaps double on a phone', () => {
    for (let i = 0; i < 50; i += 1) {
      const next = nextEyeAt(100, Math.random, false, true);
      expect(next).toBeGreaterThanOrEqual(100 + EYE.betweenStory[0] * 2);
      expect(next).toBeLessThanOrEqual(100 + EYE.betweenStory[1] * 2);
    }
    expect(eyeDue(LEGENDS_EYE.firstAfter - 1, 0, LEGENDS_EYE.firstAfter)).toBe(false);
    expect(eyeDue(LEGENDS_EYE.firstAfter, 0, LEGENDS_EYE.firstAfter)).toBe(true);
  });

  test('its sound is the softest dread sound in the library, through the event table (so the switch mutes it)', () => {
    const row = soundFor({ type: 'eye', room: 'legends' }, freshMemory());
    expect(row?.cues).toEqual([{ sound: 'eye', gain: MIX.legendsEye }]);
    const dread = Object.entries(SAMPLES).filter(([, sample]) => sample.category === 'dread');
    const softest = Math.min(...dread.map(([, sample]) => sample.level));
    expect(SAMPLES.eye.level).toBe(softest);
    expect(SAMPLES.eye.level * MIX.legendsEye).toBeLessThan(softest);
    expect(soundFor({ type: 'eye' }, freshMemory())?.cues).toEqual([{ sound: 'eye' }]);
  });

  test('never on the report, even after a long time in the legends room', () => {
    stubMatchMedia();
    legendsRoom({ width: 1440, height: 900 }, ROOM, BOOK);
    render(<EyeWatcher />);
    beActive(LEGENDS_EYE.firstAfter - 5);
    window.history.pushState({}, '', '/case/mary-celeste/report');
    beActive(EYE.betweenStory[1] * 2 + LEGENDS_EYE.firstAfter);
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
  });
});

describe('the zones', () => {
  test('the case lists its images\' dark places, validated', () => {
    expect(maryCeleste.story.some(section => (section.eyeZones ?? []).length > 0)).toBe(true);
    expect(validateCase(maryCeleste)).toEqual([]);
    const bad = { ...maryCeleste, story: maryCeleste.story.map((section, i) => (i === 0 ? { ...section, eyeZones: [{ x: 90, y: 0, w: 20, h: 10 }] } : section)) } as Case;
    expect(validateCase(bad)).toContain('Field story[0].eyeZones[0]: Must be { x, y, w, h } in percent, inside the image');
  });
});
