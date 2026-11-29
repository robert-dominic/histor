// @vitest-environment jsdom
// src/features/dread/__tests__/Eye.test.tsx
// The face: every 12 to 20s of activity, 3 to 5s, peeking from a random edge on the story pages and the desk, where
// nothing is read or pressed and no modal is up; with its sound; never under reduced motion. The case data's
// eyeZones are still validated.
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import EyeWatcher from '@/features/dread/EyeWatcher';
import gsap from 'gsap';
import { setStoryReading } from '@/lib/story-reading';
import { EYE, boxIsClear, eyeDue, faceForced, eyePlacement, nextEyeAt, slideFrom } from '@/lib/eye-watch';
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

describe('the face', () => {
  test('whole and clear, 3 to 5 seconds, with its sound, glowing eyes and mouth', () => {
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
    const face = eye!.querySelector('[data-face="svg"]')!;
    // The picture is shown whole: no darkening filter.
    expect(face.querySelector('image')).not.toBeNull();
    expect(face.querySelector('image')!.getAttribute('style')).toBeNull();
    expect(face.querySelector('[data-face="mouth"]')).not.toBeNull();
    expect(face.querySelectorAll('[data-face="gaze"] circle').length).toBeGreaterThanOrEqual(2);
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

describe('the zones', () => {
  test('the case lists its images\' dark places, validated', () => {
    expect(maryCeleste.story.some(section => (section.eyeZones ?? []).length > 0)).toBe(true);
    expect(validateCase(maryCeleste)).toEqual([]);
    const bad = { ...maryCeleste, story: maryCeleste.story.map((section, i) => (i === 0 ? { ...section, eyeZones: [{ x: 90, y: 0, w: 20, h: 10 }] } : section)) } as Case;
    expect(validateCase(bad)).toContain('Field story[0].eyeZones[0]: Must be { x, y, w, h } in percent, inside the image');
  });
});
