// @vitest-environment jsdom
// src/__tests__/sound-switch.test.tsx
// One playlist, one switch. On every page (the landing, the story, the desk, the legends, the verdict, the report) the
// header's switch is the master: off, no audio element is playing and no effect fires; on again, the music comes back
// at the master level. The music is the app's: it carries on from page to page without restarting, one track at a time.
// The desk and the verdict are thinking pages: the music fades out and pauses there, their own sounds play alone, and
// back on a music page the same track fades in from where it paused.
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
/** The desk's room tone (the clock), started in the current context and not stopped. */
const roomTonePlaying = () => {
  const room = samples.get('room-tone');
  const now = ctx()?.currentTime ?? 0;
  return (ctx()?.started ?? []).some(source => source.buffer === room && (source.stoppedAt === null || source.stoppedAt > now));
};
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

/** The music fades out over about 1.5s on arrival at a thinking page, then pauses. */
const MUSIC_OUT_MS = 1500 + 150;

/**
 * A thinking page: no music plays, the page's own effects fire; off, nothing fires; on again, still no music, and the
 * effects fire again.
 */
async function checkQuietSwitch() {
  expect(playing()).toHaveLength(0);
  expect(music.playing).toBe(false);
  const before = effectsFired();
  tryEffects();
  expect(effectsFired()).toBeGreaterThan(before);

  pressSwitch();
  expect(sound.isOn('effects')).toBe(false);
  await wait(SOUND.toggleFade * 1000 + 150);
  expect(playing()).toHaveLength(0);
  const silent = effectsFired();
  tryEffects();
  expect(effectsFired()).toBe(silent);

  pressSwitch();
  expect(sound.isOn('effects')).toBe(true);
  flushTweens();
  expect(playing()).toHaveLength(0);
  expect(music.playing).toBe(false);
  const back = effectsFired();
  tryEffects();
  expect(effectsFired()).toBeGreaterThan(back);
}

/** Into the case through the story, so the music is playing before the thinking page. */
async function fromStory(path: string) {
  renderAt(`/case/${maryCeleste.id}`);
  gesture();
  expect(playing()).toHaveLength(1);
  go(path);
  expect(window.location.pathname).toBe(path);
  // Out over about 1.5s on its own timer (no frame is flushed here), then paused.
  await wait(MUSIC_OUT_MS);
  // The samples are in: the loops of the place have begun.
  await act(async () => undefined);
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

  test('the desk: no music, the desk ambience alone', async () => {
    await fromStory(`/case/${maryCeleste.id}/files`);
    expect(playing()).toHaveLength(0);
    expect(roomTonePlaying()).toBe(true);
    await checkQuietSwitch();
  });

  test('the desk on a direct arrival: no music starts, the desk ambience plays', async () => {
    renderAt(`/case/${maryCeleste.id}/files`);
    gesture();
    await act(async () => undefined);
    expect(playing()).toHaveLength(0);
    expect(roomTonePlaying()).toBe(true);
    await checkQuietSwitch();
  });

  test('the legends volume', async () => {
    renderAt(`/case/${maryCeleste.id}/legends`);
    gesture();
    await checkSwitch();
  });

  test('the verdict: no music, its own sounds alone', async () => {
    seed(null);
    await fromStory(`/case/${maryCeleste.id}/verdict`);
    expect(playing()).toHaveLength(0);
    await checkQuietSwitch();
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
  test('the music carries on across the music pages without restarting, one track at a time, quiet on the thinking pages', async () => {
    seed('t-sinking');
    renderAt('/');
    gesture();
    pressSwitch();
    expect(playing()).toHaveLength(1);
    const first = playing()[0];
    const elements = made.length;
    const quiet = [`/case/${maryCeleste.id}/files`, `/case/${maryCeleste.id}/verdict`];
    for (const path of [`/case/${maryCeleste.id}`, ...quiet, `/case/${maryCeleste.id}/legends`, `/case/${maryCeleste.id}/report`, '/credits', '/sources', '/']) {
      go(path);
      if (quiet.includes(path)) {
        await wait(MUSIC_OUT_MS);
        expect(playing(), path).toEqual([]);
        expect(music.playing, path).toBe(false);
      } else {
        flushTweens();
        expect(playing(), path).toEqual([first]);
        expect(music.playing, path).toBe(true);
      }
    }
    expect(made.length).toBe(elements);
  });

  test('from the desk to the legends, and to the report: the same track fades back in from where it paused', async () => {
    seed('t-sinking');
    await fromStory(`/case/${maryCeleste.id}/files`);
    const first = made.find(element => APP_PLAYLIST.some(track => track.src === element.src))!;
    expect(first.paused).toBe(true);
    first.currentTime = 37.5;
    const elements = made.length;

    go(`/case/${maryCeleste.id}/legends`);
    expect(playing()).toEqual([first]);
    expect(first.currentTime).toBe(37.5);
    expect(made.length).toBe(elements);
    flushTweens();
    expect(first.volume).toBeCloseTo(MUSIC_VOLUME * sound.musicScale(), 5);

    go(`/case/${maryCeleste.id}/files`);
    await wait(MUSIC_OUT_MS);
    expect(playing()).toEqual([]);
    first.currentTime = 61;

    go(`/case/${maryCeleste.id}/report`);
    expect(playing()).toEqual([first]);
    expect(first.currentTime).toBe(61);
    expect(made.length).toBe(elements);
    flushTweens();
    expect(first.volume).toBeCloseTo(CALM_MUSIC_VOLUME * sound.musicScale(), 5);
  });

  test('with the sound off, leaving a thinking page fades nothing in', async () => {
    await fromStory(`/case/${maryCeleste.id}/files`);
    pressSwitch();
    await wait(SOUND.toggleFade * 1000 + 150);
    go(`/case/${maryCeleste.id}/legends`);
    flushTweens();
    expect(playing()).toHaveLength(0);
    expect(music.playing).toBe(false);
    // On again in the legends: the same track comes back.
    pressSwitch();
    expect(playing()).toHaveLength(1);
  });
});
