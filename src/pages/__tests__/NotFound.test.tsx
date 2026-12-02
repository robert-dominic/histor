// @vitest-environment jsdom
// src/pages/__tests__/NotFound.test.tsx
// The 404 page's one peek: after a moment the grey sheet ghost peeks in once from an edge, in one of its looks, with
// the eye sound, for 3 to 5 seconds, and goes; never the jump scare's face; never under reduced motion.
import { act, cleanup, render, screen } from '@testing-library/react';
import gsap from 'gsap';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import NotFound, { PEEK_AFTER } from '@/pages/NotFound';
import { EYE } from '@/lib/eye-watch';
import { FACE_LOOKS } from '@/lib/face-looks';
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';
import { onStoryEvent, type StoryEvent } from '@/lib/story-events';
import { stubMatchMedia } from '@/test/match-media';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderNotFound() {
  return render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <NotFound />
    </MemoryRouter>
  );
}

describe('the 404 page', () => {
  test('the sheet ghost peeks in once from an edge, after a moment, with the eye sound, and goes', () => {
    stubMatchMedia();
    const heard: StoryEvent['type'][] = [];
    const stop = onStoryEvent(event => heard.push(event.type));
    renderNotFound();
    expect(screen.getByText('Nothing on record.')).toBeDefined();
    act(() => {
      vi.advanceTimersByTime(PEEK_AFTER - 100);
    });
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    const peek = document.querySelector<HTMLElement>('[data-eye-showing]')!;
    expect(peek).not.toBeNull();
    expect(heard.filter(type => type === 'eye')).toHaveLength(1);
    expect(peek.getAttribute('aria-hidden')).toBe('true');
    expect(peek.className).toContain('pointer-events-none');
    expect(['left', 'right', 'top', 'bottom']).toContain(peek.dataset.eyeEdge);
    expect(peek.style.width).toBe(`${EYE.width}px`);
    expect(peek.style.height).toBe(`${EYE.height}px`);
    // The grey sheet's head and shoulders, in one of the six looks, its two points of light; never the face.
    const ghost = peek.querySelector<HTMLElement>('[data-ghost="sheet"]')!;
    expect(ghost.dataset.ghostVersion).toBe('peek');
    expect(ghost.querySelector('img')!.getAttribute('src')).toBe(GHOST_SHEET.peek.src);
    expect(FACE_LOOKS.map(look => look.id)).toContain(ghost.dataset.ghostLook);
    expect(ghost.querySelectorAll('[data-ghost="point"]')).toHaveLength(2);
    expect(document.querySelector(`img[src="${SCARE_FACE.flash.src}"]`)).toBeNull();
    // In, a stay of 3 to 5 seconds, then out; and once only.
    const tweens = gsap.getTweensOf(peek);
    const fadeIn = tweens.find(tween => typeof tween.vars.opacity === 'number' && tween.vars.opacity > 0)!;
    const fadeOut = tweens.find(tween => tween.vars.opacity === 0)!;
    const stay = fadeOut.startTime() - fadeIn.startTime();
    expect(stay).toBeGreaterThanOrEqual(EYE.showFor[0] - 1e-6);
    expect(stay).toBeLessThanOrEqual(EYE.showFor[1] + 1e-6);
    act(() => {
      (fadeIn.parent as gsap.core.Timeline).progress(1);
    });
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    expect(heard.filter(type => type === 'eye')).toHaveLength(1);
    stop();
  });

  test('never under reduced motion', () => {
    stubMatchMedia({ reducedMotion: true });
    renderNotFound();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(document.querySelector('[data-eye-showing]')).toBeNull();
    expect(document.querySelector('[data-ghost="sheet"]')).toBeNull();
  });
});
