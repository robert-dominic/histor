// @vitest-environment jsdom
// src/__tests__/music-start.test.tsx
// The app music starts on its own on every music page: the first gesture anywhere unlocks the sound, and on a music
// page (the landing, the story, the legends, the report, /credits, /sources) a sound that is on and has no track
// playing starts the app playlist. The story starts it as its hook ends (or is skipped), in both modes: the hook has
// sounds of its own and no music plays under it. A refresh mid-story skips the hook and starts it with the first
// gesture; the switch turned on starts it if it never started. The desk and the verdict stay quiet.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { APP_PLAYLIST } from '@/lib/sound/app-music';
import { FakeAudioContext, loadFakeSamples } from '@/test/fake-audio';
import { stubMatchMedia } from '@/test/match-media';

vi.setConfig({ testTimeout: 20_000 });

const made: FakeElement[] = [];
class FakeElement {
  src = '';
  volume = 1;
  paused = true;
  currentTime = 0;
  duration = 120;
  preload = '';
  constructor(src?: string) {
    if (src !== undefined) {
      this.src = src;
    }
    made.push(this);
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  addEventListener() {}
  removeEventListener() {}
}

/** The app playlist's elements that are playing now. */
const playing = () => made.filter(element => !element.paused && APP_PLAYLIST.some(track => track.src === element.src));
const flushTweens = () => act(() => gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1)));
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

let App: (typeof import('@/App'))['default'];
let gsap: (typeof import('gsap'))['default'];
let music: (typeof import('@/lib/sound'))['music'];
let sound: (typeof import('@/lib/sound'))['sound'];
let narrator: (typeof import('@/lib/sound'))['narrator'];

// Every test is a fresh app: new modules, so a new engine that no gesture has started and a music player that has
// never played.
beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  sessionStorage.clear();
  stubMatchMedia({ desktop: true });
  vi.stubGlobal('Audio', FakeElement);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  ({ default: gsap } = await import('gsap'));
  // The loaders are off under test (src/test/setup.ts): off again in the fresh modules.
  (await import('@/lib/preloader')).setLoadersEnabled(false);
  ({ music, narrator, sound } = await import('@/lib/sound'));
  const { SAMPLE_NAMES, samples } = await import('@/lib/sound/samples');
  loadFakeSamples(samples, SAMPLE_NAMES);
  expect(sound.isOn('effects')).toBe(true);
  expect(sound.running).toBe(false);
  ({ default: App } = await import('@/App'));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  made.length = 0;
  window.history.pushState({}, '', '/');
});

function renderAt(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

function go(path: string) {
  act(() => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

/** The landing: a click on the open case's frame, then its short transition into the case. */
function openFromLanding() {
  fireEvent.click(screen.getByRole('link', { name: `Open the case: ${maryCeleste.title}` }));
  act(() => gsap.globalTimeline.getChildren(false, false, true).filter(child => child.data === 'landing-enter').forEach(child => child.progress(1)));
  expect(window.location.pathname).toBe(`/case/${maryCeleste.id}`);
}

/** The play choice, pressed, with its stamp and exit settled (the hook is then on screen). */
function choose(mode: 'Read at my own pace' | 'Play the story') {
  fireEvent.click(screen.getByRole('button', { name: mode }));
  flushTweens();
  flushTweens();
}

/** The page's sound switch: the case header's Sound button, or the landing header's music button. */
function pressSwitch() {
  const button = document.querySelector<HTMLButtonElement>('[data-sound="toggle"]') ?? document.querySelector<HTMLButtonElement>('[data-landing="music"]');
  expect(button, 'the sound switch').not.toBeNull();
  act(() => button!.click());
}

/**
 * The hook's own timeline, run to its end as if every line had been shown and every clip heard: the dissolve into the
 * story begins. Each narrated line holds the timeline until its clip ends; here each clip ends at once.
 */
async function endHook() {
  expect(screen.getByRole('region', { name: 'The hook' })).toBeTruthy();
  vi.spyOn(narrator, 'play').mockResolvedValue(undefined);
  const hookTimeline = () => gsap.globalTimeline.getChildren(false, false, true).filter(child => child.data === 'hook');
  for (let pass = 0; pass < 40 && hookTimeline().length > 0; pass += 1) {
    await act(async () => {
      hookTimeline().forEach(child => child.resume().progress(1));
    });
  }
  // The end kills the hook's timeline as the dissolve begins.
  expect(hookTimeline()).toHaveLength(0);
}

/** The hook's Skip, pressed: the dissolve into the story begins at once. */
function skipHook() {
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
}

/** The music fades out over about 1.5s under the hook, then pauses. */
const MUSIC_OUT_MS = 1500 + 150;

const MODES = ['Read at my own pace', 'Play the story'] as const;

describe('no music under the hook', () => {
  for (const mode of MODES) {
    test(`fresh app, a direct URL, "${mode}": no music while the hook plays; it starts as the hook ends`, async () => {
      renderAt(`/case/${maryCeleste.id}`);
      choose(mode);
      expect(sound.running).toBe(true);
      expect(playing()).toHaveLength(0);
      expect(music.playing).toBe(false);
      await endHook();
      expect(playing()).toHaveLength(1);
      expect(music.playing).toBe(true);
    });

    test(`fresh app, the landing, a frame, "${mode}": the landing's music fades out under the hook and comes back with the story`, async () => {
      renderAt('/');
      openFromLanding();
      expect(playing()).toHaveLength(1);
      const first = playing()[0];
      choose(mode);
      expect(music.playing).toBe(false);
      await wait(MUSIC_OUT_MS);
      expect(playing()).toHaveLength(0);
      first.currentTime = 21;
      skipHook();
      expect(playing()).toEqual([first]);
      expect(first.currentTime).toBe(21);
      expect(music.playing).toBe(true);
    });
  }

  test('fresh app: skipping the hook starts the music', () => {
    renderAt(`/case/${maryCeleste.id}`);
    choose('Read at my own pace');
    expect(playing()).toHaveLength(0);
    skipHook();
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
    // The dissolve finished, into the story proper: still the one track.
    flushTweens();
    expect(playing()).toHaveLength(1);
  });

  test('fresh app: the hook that never signals its end, the music starts on the fallback timer', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      renderAt(`/case/${maryCeleste.id}`);
      choose('Read at my own pace');
      expect(playing()).toHaveLength(0);
      act(() => vi.advanceTimersByTime(10_000));
      expect(playing()).toHaveLength(0);
      act(() => vi.advanceTimersByTime(120_000));
      expect(playing()).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test('fresh app, a refresh in the middle of the story: no hook, and the first gesture starts the music', () => {
    cleanup();
    sessionStorage.setItem(`histor:story-live:${maryCeleste.id}`, '1');
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' } as unknown as PerformanceEntry]);
    renderAt(`/case/${maryCeleste.id}`);
    expect(screen.queryByRole('region', { name: 'The hook' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Read at my own pace' })).toBeNull();
    expect(playing()).toHaveLength(0);
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });
});

describe('the music starts on its own on every music page', () => {
  test('fresh app, a direct URL to the story: the mode choice unlocks the sound; the music waits for the story', () => {
    renderAt(`/case/${maryCeleste.id}`);
    expect(playing()).toHaveLength(0);
    choose('Read at my own pace');
    expect(playing()).toHaveLength(0);
    skipHook();
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('fresh app, the story: the sound switch off, then on, starts the music (it does not only resume)', () => {
    renderAt(`/case/${maryCeleste.id}`);
    // The reader turns the card's Sound switch off and picks a mode: the gesture, with the sound off.
    act(() => screen.getByRole('switch', { name: 'Sound' }).click());
    expect(sound.isOn('effects')).toBe(false);
    choose('Read at my own pace');
    skipHook();
    expect(playing()).toHaveLength(0);
    // The header's Sound switch on: the music starts, though it never had.
    pressSwitch();
    expect(sound.isOn('effects')).toBe(true);
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('fresh app, the landing: the music button as the first gesture starts the music (it does not turn it off)', () => {
    renderAt('/');
    const button = document.querySelector<HTMLButtonElement>('[data-landing="music"]')!;
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(sound.isOn('effects')).toBe(true);
    expect(playing()).toHaveLength(1);
    // Pressed again while it plays: everything off, as before.
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(sound.isOn('effects')).toBe(false);
  });

  test('fresh app, /credits and /sources: the first gesture starts the music', () => {
    renderAt('/credits');
    expect(playing()).toHaveLength(0);
    fireEvent.click(document.body);
    expect(playing()).toHaveLength(1);
    const first = playing()[0];
    go('/sources');
    expect(playing()).toEqual([first]);
  });

  test('the landing: the first click anywhere starts the music', () => {
    renderAt('/');
    expect(playing()).toHaveLength(0);
    fireEvent.click(document.body);
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('a direct URL to the legends: the first gesture starts the music', () => {
    renderAt(`/case/${maryCeleste.id}/legends`);
    expect(playing()).toHaveLength(0);
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(playing()).toHaveLength(1);
  });

  test('the quiet pages: a direct URL to the desk, and a gesture, start no music', () => {
    renderAt(`/case/${maryCeleste.id}/files`);
    fireEvent.click(document.body);
    expect(playing()).toHaveLength(0);
    expect(music.playing).toBe(false);
  });

  test('the story, then the desk: paused; the desk, then the legends: the same track resumes where it paused', async () => {
    renderAt(`/case/${maryCeleste.id}`);
    choose('Read at my own pace');
    skipHook();
    expect(playing()).toHaveLength(1);
    const first = playing()[0];
    go(`/case/${maryCeleste.id}/files`);
    await wait(1500 + 150);
    expect(playing()).toHaveLength(0);
    first.currentTime = 44;
    const elements = made.length;
    go(`/case/${maryCeleste.id}/legends`);
    expect(playing()).toEqual([first]);
    expect(first.currentTime).toBe(44);
    expect(made.length).toBe(elements);
  });
});
