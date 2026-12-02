// @vitest-environment jsdom
// src/__tests__/sound-switch.test.tsx
// One playlist, one switch. On every page (the landing, the story, the desk, the legends, the verdict, the report) the
// header's switch is the master: off, no audio element is playing and no effect fires; on again, the music comes back
// at the master level. The music is the app's: it carries on from page to page without restarting, one track at a time.
// Every element and context made here is checked to come from the sound system (src/lib/sound).
import { act, cleanup, render } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { music, narrator, sound } from '@/lib/sound';
import { APP_PLAYLIST, CALM_MUSIC_VOLUME, MUSIC_VOLUME } from '@/lib/sound/app-music';
import { SOUND } from '@/lib/sound/levels';
import { SAMPLE_NAMES, samples } from '@/lib/sound/samples';
import { emitStoryEvent, type StoryEvent } from '@/lib/story-events';
import { FakeAudioContext, loadFakeSamples } from '@/test/fake-audio';
import { stubMatchMedia } from '@/test/match-media';

// A reload of the story: no play choice and no hook, straight back into the story (the music asks to play at once).
vi.mock('@/lib/story-position', async importOriginal => ({ ...(await importOriginal<object>()), isCaseReload: () => true }));

vi.setConfig({ testTimeout: 20_000 });

/** Audio made anywhere but src/lib/sound (by stack): the test fails on any. */
const outsiders: string[] = [];
function checkMaker(what: string): void {
  const frames = (new Error().stack ?? '').split('\n').filter(line => line.trim().startsWith('at ') && !line.includes('sound-switch.test'));
  const maker = frames[0] ?? '';
  if (!maker.includes('/src/lib/sound/')) {
    outsiders.push(`${what}: ${maker.trim()}`);
  }
}

const made: FakeElement[] = [];
class FakeElement {
  src = '';
  volume = 1;
  paused = true;
  currentTime = 0;
  duration = 120;
  preload = '';
  constructor(src?: string) {
    checkMaker('an audio element');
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

class CheckedContext extends FakeAudioContext {
  constructor() {
    super();
    checkMaker('an AudioContext');
  }
}

const playing = () => made.filter(element => !element.paused);
const ctx = () => sound.context as unknown as FakeAudioContext | null;
const effectsFired = () => FakeAudioContext.made.reduce((sum, each) => sum + each.started.length, 0);
const flushTweens = () => act(() => gsap.globalTimeline.getChildren(true, true, true).forEach(child => child.progress(1)));
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

/** Tries every kind of effect: a click, a stamp, a file, a legends page turn, a dread sound. */
function tryEffects(): void {
  act(() => {
    ctx()?.advance(10);
    const events: StoryEvent[] = [{ type: 'ui-click' }, { type: 'stamp-hit' }, { type: 'folder-lift' }, { type: 'volume-turn' }, { type: 'eye' }];
    events.forEach(emitStoryEvent);
  });
}

let App: (typeof import('@/App'))['default'];

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  stubMatchMedia({ desktop: true });
  vi.stubGlobal('Audio', FakeElement);
  vi.stubGlobal('AudioContext', CheckedContext);
  vi.spyOn(document, 'createElement').mockImplementation(((real: typeof document.createElement) =>
    function (this: Document, tag: string, options?: ElementCreationOptions) {
      if (/^(audio|video)$/i.test(tag)) {
        checkMaker(`a <${tag}> element`);
      }
      return real.call(this, tag, options);
    })(Document.prototype.createElement) as typeof document.createElement);
  loadFakeSamples(samples, SAMPLE_NAMES);
  sound.setOn('effects', true);
  sound.setVolume('effects', SOUND.defaultVolume);
  ({ default: App } = await import('@/App'));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  made.length = 0;
  window.history.pushState({}, '', '/');
  expect(outsiders).toEqual([]);
});

/** The investigation the verdict and the report need: enough files opened, and (for the report) a verdict. */
function seed(verdict: string | null): void {
  const opened = maryCeleste.evidence.slice(0, maryCeleste.closeThreshold).map(item => item.id);
  localStorage.setItem(`histor:case:${maryCeleste.id}`, JSON.stringify({ opened, pins: {}, verdict }));
}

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

/** The reader's first gesture: it unlocks the sound. */
function gesture() {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
  });
}

/** The page's sound switch: the case header's Sound button, or the landing header's music button. */
function pressSwitch() {
  const button = document.querySelector<HTMLButtonElement>('[data-sound="toggle"]') ?? document.querySelector<HTMLButtonElement>('[data-landing="music"]');
  expect(button, 'the sound switch').not.toBeNull();
  act(() => button!.click());
}

async function checkSwitch(level = MUSIC_VOLUME) {
  // On: one track of the app playlist plays, and effects fire.
  expect(playing()).toHaveLength(1);
  expect(APP_PLAYLIST.map(track => track.src)).toContain(playing()[0].src);
  const before = effectsFired();
  tryEffects();
  expect(effectsFired()).toBeGreaterThan(before);

  // Off: after the toggle fade, nothing plays and nothing fires; the narrator is silent too.
  pressSwitch();
  expect(sound.isOn('effects')).toBe(false);
  await wait(SOUND.toggleFade * 1000 + 150);
  expect(playing()).toHaveLength(0);
  const silent = effectsFired();
  const elements = made.length;
  tryEffects();
  await act(() => narrator.play('/audio/voice/mary-celeste/ch1-1.mp3'));
  expect(effectsFired()).toBe(silent);
  expect(made.length).toBe(elements);
  expect(sound.nodes!.gate.effects.gain.value === 0 || (sound.nodes!.gate.effects.gain as unknown as { target: number }).target === 0).toBe(true);

  // On again: the same track comes back, at the master level; effects fire again.
  pressSwitch();
  expect(sound.isOn('effects')).toBe(true);
  expect(playing()).toHaveLength(1);
  expect(made.length).toBe(elements);
  flushTweens();
  expect(playing()[0].volume).toBeCloseTo(level * sound.musicScale(), 5);
  const back = effectsFired();
  tryEffects();
  expect(effectsFired()).toBeGreaterThan(back);
}

describe('the one switch, on every page', () => {
  test('the landing: the music button starts the app playlist; off silences everything; on brings it back', async () => {
    renderAt('/');
    gesture();
    // The landing never starts the music by itself.
    expect(playing()).toHaveLength(0);
    pressSwitch();
    await checkSwitch();
  });

  test('the story', async () => {
    renderAt(`/case/${maryCeleste.id}`);
    gesture();
    await checkSwitch();
  });

  test('the desk', async () => {
    renderAt(`/case/${maryCeleste.id}/files`);
    gesture();
    await checkSwitch();
  });

  test('the legends volume', async () => {
    renderAt(`/case/${maryCeleste.id}/legends`);
    gesture();
    await checkSwitch();
  });

  test('the verdict', async () => {
    seed(null);
    renderAt(`/case/${maryCeleste.id}/verdict`);
    gesture();
    expect(window.location.pathname).toBe(`/case/${maryCeleste.id}/verdict`);
    await checkSwitch();
  });

  test('the report: the same playlist at its calmer level (it has no track of its own)', async () => {
    seed('t-sinking');
    renderAt(`/case/${maryCeleste.id}/report`);
    gesture();
    expect(window.location.pathname).toBe(`/case/${maryCeleste.id}/report`);
    flushTweens();
    expect(playing()[0].volume).toBeCloseTo(CALM_MUSIC_VOLUME * sound.musicScale(), 5);
    await checkSwitch(CALM_MUSIC_VOLUME);
  });
});

describe('one playlist across the app', () => {
  test('the music carries on from page to page without restarting, one track at a time, and the switch reaches it on each', async () => {
    seed('t-sinking');
    renderAt('/');
    gesture();
    pressSwitch();
    expect(playing()).toHaveLength(1);
    const first = playing()[0];
    for (const path of [`/case/${maryCeleste.id}`, `/case/${maryCeleste.id}/files`, `/case/${maryCeleste.id}/legends`, `/case/${maryCeleste.id}/verdict`, `/case/${maryCeleste.id}/report`, '/credits', '/']) {
      go(path);
      flushTweens();
      expect(playing(), path).toEqual([first]);
      expect(music.playing, path).toBe(true);
    }
    // The desk again, after all that: the switch still silences the music it did not start.
    go(`/case/${maryCeleste.id}/files`);
    pressSwitch();
    await wait(SOUND.toggleFade * 1000 + 150);
    expect(playing()).toHaveLength(0);
    pressSwitch();
    expect(playing()).toEqual([first]);
  });
});
