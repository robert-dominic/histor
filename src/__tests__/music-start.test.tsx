// @vitest-environment jsdom
// src/__tests__/music-start.test.tsx
// The app music starts on its own on every music page: the first gesture anywhere unlocks the sound, and on a music
// page (the landing, the story, the legends, the report, /credits, /sources) a sound that is on and has no track
// playing starts the app playlist. The story starts it once the reader has chosen a mode, in both modes; a direct
// arrival starts it with the first gesture; the switch turned on starts it if it never started. The desk and the
// verdict stay quiet.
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
  ({ music, sound } = await import('@/lib/sound'));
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

describe('the music starts on its own on every music page', () => {
  test('fresh app: the landing, a frame, the story, "Read at my own pace": the music plays', () => {
    renderAt('/');
    openFromLanding();
    choose('Read at my own pace');
    expect(playing()).toHaveLength(1);
    // Past the hook, into the story proper: still the one track.
    flushTweens();
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('fresh app: the landing, a frame, the story, "Play the story": the music plays', () => {
    renderAt('/');
    openFromLanding();
    choose('Play the story');
    expect(playing()).toHaveLength(1);
    flushTweens();
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('fresh app, a direct URL to the story: the first gesture, the mode choice, starts the music', () => {
    renderAt(`/case/${maryCeleste.id}`);
    expect(playing()).toHaveLength(0);
    choose('Read at my own pace');
    expect(playing()).toHaveLength(1);
    expect(music.playing).toBe(true);
  });

  test('fresh app, the story: the sound switch off, then on, starts the music (it does not only resume)', () => {
    renderAt(`/case/${maryCeleste.id}`);
    // The reader turns the card's Sound switch off and picks a mode: the gesture, with the sound off.
    act(() => screen.getByRole('switch', { name: 'Sound' }).click());
    expect(sound.isOn('effects')).toBe(false);
    choose('Read at my own pace');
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
