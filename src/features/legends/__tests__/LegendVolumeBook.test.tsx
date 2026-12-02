// @vitest-environment jsdom
// src/features/legends/__tests__/LegendVolumeBook.test.tsx
// The volume with the real page-turner (StPageFlip), as far as jsdom can go: the library takes the leaves React draws
// into, the end page is the last leaf and curls as paper, a phone's controls all turn in portrait, and the library's
// frame loop stops when the book goes away. Frames are driven by hand: requestAnimationFrame is a queue here.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import LegendVolume from '@/features/legends/LegendVolume';
import { volumeSize } from '@/lib/legend-volume';
import { stubMatchMedia } from '@/test/match-media';

// These tests turn the real book page by page: a few seconds each alone, more beside the rest of the suite.
vi.setConfig({ testTimeout: 20_000 });

vi.mock('@/features/story/use-story-music', () => ({ useStoryMusic: vi.fn() }));

let frames: FrameRequestCallback[] = [];
let now = 0;

/** Runs the frames asked for so far (and only those), `count` times, 16ms apart. */
function runFrames(count: number) {
  for (let frame = 0; frame < count; frame += 1) {
    const due = frames;
    frames = [];
    now += 16;
    due.forEach(callback => callback(now));
  }
}

function setScreen(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

function renderVolume() {
  stubMatchMedia();
  return render(
    <MemoryRouter initialEntries={['/case/mary-celeste/legends']}>
      <Routes>
        <Route path="/case/:id/legends" element={<LegendVolume />} />
      </Routes>
    </MemoryRouter>
  );
}

const label = () => document.querySelector('[data-volume-label]')?.textContent ?? '';

beforeEach(() => {
  // GSAP keeps the requestAnimationFrame it found when it woke; wake it now, before the queue goes in, and keep it
  // awake, so only the page-turner's frames come through the queue.
  gsap.ticker.wake();
  gsap.config({ autoSleep: 0 });
  frames = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
});

afterEach(() => {
  cleanup();
  gsap.globalTimeline.clear();
  gsap.config({ autoSleep: 120 });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  setScreen(1024, 768);
});

describe('the volume with StPageFlip', () => {
  test('on a laptop the library holds the drawn leaves, open at the title page, and ends on the end page', () => {
    setScreen(1440, 900);
    const errors = vi.spyOn(console, 'error');
    renderVolume();
    expect(document.querySelector('[data-volume-book="flip"] .stf__parent')).not.toBeNull();
    const leaves = [...document.querySelectorAll<HTMLElement>('.stf__block .volume-leaf')];
    expect(leaves.length).toBeGreaterThan(10);
    expect(leaves[0].textContent).toContain('Bound for the Histor archive');
    expect(leaves[leaves.length - 1].textContent).toContain('Here the legends end.');
    // No cover and no back board: every leaf is paper.
    expect(leaves.some(leaf => leaf.classList.contains('--hard'))).toBe(false);
    expect(errors).not.toHaveBeenCalled();
  });

  test('no animation frame is still asked for once the book has gone', () => {
    setScreen(1440, 900);
    const { unmount } = renderVolume();
    // The library's loop runs: every frame asks for the next.
    runFrames(3);
    expect(frames.length).toBeGreaterThan(0);
    unmount();
    expect(document.querySelector('.stf__parent')).toBeNull();
    runFrames(3);
    expect(frames).toHaveLength(0);
    // The real requestAnimationFrame is back for everyone else.
    const callback = vi.fn();
    requestAnimationFrame(callback);
    expect(frames).toEqual([callback]);
  });

  test('a book rebuilt by a resize leaves no frame loop behind either', () => {
    setScreen(1440, 900);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { unmount } = renderVolume();
      runFrames(2);
      act(() => {
        setScreen(1280, 800);
        window.dispatchEvent(new Event('resize'));
        vi.advanceTimersByTime(400);
      });
      runFrames(3);
      // One book, one loop: a frame asked for by the one book left.
      expect(frames).toHaveLength(1);
      unmount();
      runFrames(3);
      expect(frames).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test('on a phone held upright, Next page, Previous page and Contents all turn the real book', () => {
    setScreen(375, 667);
    const size = volumeSize(375, 667);
    // jsdom lays nothing out: give the library's page area the size it has on a phone.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('stf__block') ? size.pageWidth : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('stf__block') ? size.pageHeight : 0;
    });
    renderVolume();
    expect(label()).toBe('The cover');
    /** Presses a control and lets the turn play out, frame by frame. */
    const press = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name }));
      act(() => runFrames(90));
    };
    press('Next page');
    expect(label()).toMatch(/^Page 1 of \d+$/);
    press('Next page');
    expect(label()).toMatch(/^Page 2 of \d+$/);
    press('Previous page');
    expect(label()).toMatch(/^Page 1 of \d+$/);
    press('Next page');
    press('Next page');
    press('Next page');
    expect(label()).toMatch(/^Page 4 of \d+$/);
    press('Previous page');
    expect(label()).toMatch(/^Page 3 of \d+$/);
    press('Contents');
    expect(label()).toMatch(/^Page 2 of \d+$/);
    press('Next page');
    expect(label()).toMatch(/^Page 3 of \d+$/);
  });
});
