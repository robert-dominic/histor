// @vitest-environment jsdom
// src/lib/sound/__tests__/playlist.test.ts
// The one app playlist and its player: every track of the library, shuffled, a quiet bed fading in over about 3s and
// out over 1.5s, crossfading between tracks; a stop always ends in a pause, even with no animation frame; and the app's
// music, which follows the header's sound switch and goes quiet on the thinking pages (the desk, the verdict).
import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MUSIC_LIBRARY } from '@/lib/music-library';
import { APP_PLAYLIST, AppMusic, CALM_MUSIC_VOLUME, MUSIC_VOLUME } from '@/lib/sound/app-music';
import { SoundEngine } from '@/lib/sound/engine';
import { SOUND } from '@/lib/sound/levels';
import { Narrator } from '@/lib/sound/narration';
import { PlaylistPlayer, artistOf, musicTip, shuffleOrder } from '@/lib/sound/playlist';
import { fakeContextMaker } from '@/test/fake-audio';

class FakeAudio {
  volume = 1;
  currentTime = 0;
  duration = 100;
  paused = true;
  preload = '';
  readonly listeners = new Map<string, Set<() => void>>();
  readonly src: string;
  constructor(src: string) {
    this.src = src;
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, (this.listeners.get(type) ?? new Set()).add(listener));
  }
  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener);
  }
  emit(type: string) {
    this.listeners.get(type)?.forEach(listener => listener());
  }
}

const made: FakeAudio[] = [];
const createAudio = (src: string) => {
  const audio = new FakeAudio(src);
  made.push(audio);
  return audio as unknown as HTMLAudioElement;
};
const make = (tracks = APP_PLAYLIST) => new PlaylistPlayer(tracks, { createAudio, volume: MUSIC_VOLUME });
const sounding = () => made.filter(audio => !audio.paused);

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  made.length = 0;
  gsap.globalTimeline.clear();
  vi.useRealTimers();
});

describe('one app playlist', () => {
  test('every track of the library, landing and story folders alike, each with a credit', () => {
    expect(APP_PLAYLIST).toEqual(MUSIC_LIBRARY);
    expect(APP_PLAYLIST.some(track => track.src.startsWith('/audio/music/landing/'))).toBe(true);
    expect(APP_PLAYLIST.some(track => track.src.startsWith('/audio/music/story/'))).toBe(true);
    expect(APP_PLAYLIST.every(track => track.credit.trim() !== '')).toBe(true);
    expect(new Set(APP_PLAYLIST.map(track => track.src)).size).toBe(APP_PLAYLIST.length);
    expect(MUSIC_VOLUME).toBe(0.15);
    expect(CALM_MUSIC_VOLUME).toBe(0.1);
  });

  test('shuffled: every track once a round, and a new round never repeats the last track', () => {
    const list = [1, 2, 3, 4].map(n => ({ src: `/${n}.mp3`, title: `T${n}`, credit: 'c' }));
    const order = shuffleOrder(list, null, () => 0);
    expect([...order].sort((a, b) => a.src.localeCompare(b.src))).toEqual(list);
    expect(order.map(track => track.src)).not.toEqual(list.map(track => track.src));
    const again = shuffleOrder(list, order.at(-1)!, () => 0.99);
    expect(again[0].src).not.toBe(order.at(-1)!.src);
    expect(again).toHaveLength(4);
  });

  test('the player goes through a whole shuffled round before any track comes again', () => {
    const list = [1, 2, 3].map(n => ({ src: `/${n}.mp3`, title: `T${n}`, credit: 'c' }));
    const music = make(list);
    music.start();
    for (let i = 0; i < 2; i += 1) {
      made.at(-1)!.emit('ended');
    }
    expect(new Set(made.map(audio => audio.src)).size).toBe(3);
  });
});

describe('the player', () => {
  test('off until started: nothing is created or played by itself', () => {
    const music = make();
    expect(music.playing).toBe(false);
    expect(made).toHaveLength(0);
  });

  test('starting fades a track in to the quiet level over about 3s', () => {
    const music = make();
    music.start();
    expect(music.playing).toBe(true);
    expect(made).toHaveLength(1);
    expect(made[0].volume).toBe(0);
    expect(made[0].paused).toBe(false);
    const fade = gsap.getTweensOf(made[0])[0];
    expect(fade.vars.volume).toBe(MUSIC_VOLUME);
    expect(fade.duration()).toBe(3);
    fade.progress(1);
    expect(made[0].volume).toBeCloseTo(0.15, 5);
  });

  test('stopping fades out over 1.5s, then pauses on its own timer, even with no animation frame; starting again resumes it', () => {
    vi.useFakeTimers();
    const music = make();
    music.start();
    gsap.getTweensOf(made[0])[0].progress(1);
    music.stop();
    expect(music.playing).toBe(false);
    const out = gsap.getTweensOf(made[0])[0];
    expect(out.vars.volume).toBe(0);
    expect(out.duration()).toBe(1.5);
    expect(made[0].paused).toBe(false);
    // No GSAP frame at all: the timer still pauses it.
    vi.advanceTimersByTime(1600);
    expect(made[0].paused).toBe(true);
    music.start();
    expect(made).toHaveLength(1);
    expect(made[0].paused).toBe(false);
    expect(gsap.getTweensOf(made[0])[0].vars.volume).toBe(MUSIC_VOLUME);
  });

  test('started again while fading out: the same track comes back, and the old timer does not pause it', () => {
    vi.useFakeTimers();
    const music = make();
    music.start();
    music.stop();
    music.start();
    vi.advanceTimersByTime(5000);
    expect(made).toHaveLength(1);
    expect(made[0].paused).toBe(false);
  });

  test('near the end of a track the next one crossfades in over it; the crossfade is the only time two sound', () => {
    vi.useFakeTimers();
    const music = make();
    music.start();
    gsap.getTweensOf(made[0])[0].progress(1);
    made[0].currentTime = 98;
    made[0].emit('timeupdate');
    expect(made).toHaveLength(2);
    expect(made[1].src).not.toBe(made[0].src);
    expect(gsap.getTweensOf(made[1])[0].vars.volume).toBe(MUSIC_VOLUME);
    const leaving = gsap.getTweensOf(made[0])[0];
    expect(leaving.vars.volume).toBe(0);
    expect(leaving.duration()).toBe(3);
    expect(music.voices).toBe(2);
    vi.advanceTimersByTime(3100);
    expect(made[0].paused).toBe(true);
    expect(music.voices).toBe(1);
    expect(music.track!.src).toBe(made[1].src);
  });

  test('progress: how far through the current track, and 0 again for the next one', () => {
    const music = make();
    expect(music.progress()).toBe(0);
    music.start();
    made[0].duration = 200;
    made[0].currentTime = 50;
    expect(music.progress()).toBe(0.25);
    made[0].currentTime = 198;
    made[0].emit('timeupdate');
    expect(music.track!.src).toBe(made[1].src);
    expect(music.progress()).toBe(0);
  });

  test('halt: every element paused at once, crossfading or not', () => {
    const music = make();
    music.start();
    made[0].currentTime = 98;
    made[0].emit('timeupdate');
    music.halt();
    expect(sounding()).toHaveLength(0);
    expect(music.playing).toBe(false);
  });

  test('the tooltip: "Play music", then the track playing with its artist', () => {
    expect(artistOf({ src: '', title: '', credit: 'Universfield (Pixabay)' })).toBe('Universfield');
    expect(artistOf({ src: '', title: '', credit: 'Music by Alana Jordan from Pixabay (https://pixabay.com/users/x/, track 1)' })).toBe('Alana Jordan');
    const deepSea = { src: '/x.mp3', title: 'Deep Sea', credit: 'Universfield (Pixabay)' };
    expect(musicTip(deepSea, true)).toBe('Now playing · Universfield');
    expect(musicTip(deepSea, false)).toBe('Play music');
    expect(musicTip(null, true)).toBe('Play music');
  });

  test('an empty playlist plays nothing, without errors', () => {
    const music = new PlaylistPlayer([], { createAudio: () => null, volume: MUSIC_VOLUME });
    expect(() => music.start()).not.toThrow();
    expect(music.playing).toBe(false);
  });
});

describe('the app music follows the one switch', () => {
  function setup() {
    const { create } = fakeContextMaker();
    const engine = new SoundEngine({ createContext: create });
    const narrator = new Narrator(engine, () => null);
    const music = new AppMusic(engine, narrator, { createAudio });
    const disconnect = music.connect();
    return { engine, music, disconnect };
  }

  test('nothing before the sound has started, nor before the reader asks for music', () => {
    const { engine, music, disconnect } = setup();
    music.request();
    expect(made).toHaveLength(0);
    engine.unlock();
    expect(sounding()).toHaveLength(1);
    disconnect();
    const second = setup();
    second.engine.unlock();
    expect(sounding()).toHaveLength(0);
    second.disconnect();
  });

  test('off at the switch: out over the toggle fade, then paused; on again: the same track, back at the master level', () => {
    vi.useFakeTimers();
    const { engine, music, disconnect } = setup();
    engine.unlock();
    music.request();
    expect(sounding()).toHaveLength(1);
    engine.setOn('effects', false);
    expect(music.playing).toBe(false);
    expect(gsap.getTweensOf(made[0])[0].duration()).toBe(SOUND.toggleFade);
    vi.advanceTimersByTime(SOUND.toggleFade * 1000 + 100);
    expect(sounding()).toHaveLength(0);
    engine.setOn('effects', true);
    expect(made).toHaveLength(1);
    expect(sounding()).toHaveLength(1);
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    expect(made[0].volume).toBeCloseTo(MUSIC_VOLUME * engine.musicScale(), 5);
    disconnect();
  });

  test('the slider is the master: the music follows its level', () => {
    const { engine, music, disconnect } = setup();
    engine.unlock();
    music.request();
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    engine.setVolume('effects', SOUND.defaultVolume / 2);
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    expect(made[0].volume).toBeCloseTo(MUSIC_VOLUME / 2, 5);
    disconnect();
  });

  test('the report\'s calmer level: down while it is held, back once let go; the same track plays on', () => {
    const { engine, music, disconnect } = setup();
    engine.unlock();
    music.request();
    const release = music.calm();
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    expect(made[0].volume).toBeCloseTo(CALM_MUSIC_VOLUME * engine.musicScale(), 5);
    release();
    release();
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    expect(made[0].volume).toBeCloseTo(MUSIC_VOLUME * engine.musicScale(), 5);
    expect(made).toHaveLength(1);
    disconnect();
  });

  test('a thinking page holds it quiet: out over 1.5s on its own timer, paused; let go, the same track fades in from where it paused', () => {
    vi.useFakeTimers();
    const { engine, music, disconnect } = setup();
    engine.unlock();
    music.request();
    gsap.getTweensOf(made[0]).forEach(each => each.progress(1));
    made[0].currentTime = 42;
    const release = music.quiet();
    expect(music.playing).toBe(false);
    expect(gsap.getTweensOf(made[0])[0].duration()).toBe(1.5);
    // No animation frame runs: the pause still comes, on the timer.
    vi.advanceTimersByTime(1500 + 100);
    expect(sounding()).toHaveLength(0);
    // Asked for again on the thinking page: still quiet.
    music.request();
    expect(sounding()).toHaveLength(0);
    release();
    release();
    expect(made).toHaveLength(1);
    expect(sounding()).toEqual([made[0]]);
    expect(made[0].currentTime).toBe(42);
    expect(gsap.getTweensOf(made[0])[0].vars.volume).toBeCloseTo(MUSIC_VOLUME * engine.musicScale(), 5);
    disconnect();
  });

  test('quiet and the switch: off while quiet, nothing fades in on leaving; on again, it plays only once no page holds it quiet', () => {
    vi.useFakeTimers();
    const { engine, music, disconnect } = setup();
    engine.unlock();
    music.request();
    const release = music.quiet();
    vi.advanceTimersByTime(1500 + 100);
    engine.setOn('effects', false);
    release();
    expect(sounding()).toHaveLength(0);
    expect(music.playing).toBe(false);
    const again = music.quiet();
    engine.setOn('effects', true);
    expect(sounding()).toHaveLength(0);
    again();
    expect(sounding()).toEqual([made[0]]);
    expect(made).toHaveLength(1);
    disconnect();
  });

  test('asked for again and again (every page that wants it): still one track, never restarted', () => {
    const { engine, music, disconnect } = setup();
    engine.unlock();
    for (let i = 0; i < 5; i += 1) {
      music.request();
    }
    expect(made).toHaveLength(1);
    expect(sounding()).toHaveLength(1);
    disconnect();
    expect(sounding()).toHaveLength(0);
  });
});
