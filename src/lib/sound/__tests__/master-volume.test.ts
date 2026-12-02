// @vitest-environment jsdom
// The header's slider is the master: lowering it lowers the effects, the music and the voice together, and the level is remembered.
import { beforeEach, expect, test } from 'vitest';
import { SoundEngine } from '@/lib/sound/engine';
import { NARRATION, SOUND, SOUND_KEYS } from '@/lib/sound/levels';
import { Narrator } from '@/lib/sound/narration';
import { PlaylistPlayer } from '@/lib/sound/playlist';
import { fakeContextMaker } from '@/test/fake-audio';

class FakeAudio extends EventTarget {
  volume = 1;
  paused = true;
  duration = 100;
  currentTime = 0;
  readonly src: string;
  constructor(src = '') {
    super();
    this.src = src;
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

beforeEach(() => localStorage.clear());

test('lowering the slider lowers the music and the voice, each keeping its own balance, and is remembered', () => {
  const engine = new SoundEngine({ createContext: fakeContextMaker().create });
  engine.unlock();
  const voices: FakeAudio[] = [];
  const narrator = new Narrator(engine, src => {
    const audio = new FakeAudio(src);
    voices.push(audio);
    return audio as unknown as HTMLAudioElement;
  });
  const tracks: FakeAudio[] = [];
  const music = new PlaylistPlayer([{ src: 'a.mp3', title: 'A', credit: '' }], {
    createAudio: src => {
      const audio = new FakeAudio(src);
      tracks.push(audio);
      return audio as unknown as HTMLAudioElement;
    },
    random: () => 0,
    volume: 0.15,
    scale: () => engine.musicScale(),
  });

  engine.setVolume('effects', 1);
  music.start();
  music.refresh(0);
  void narrator.play('v.mp3');
  music.refresh(0);
  const loud = { music: tracks[0].volume, voice: voices[0].volume };
  // The voice is at its own level; the music, under the voice, sits well below its bed level.
  expect(loud.voice).toBeCloseTo(NARRATION.volume, 5);
  expect(loud.music).toBeLessThan(0.15 * 0.5);

  engine.setVolume('effects', 0.4);
  music.refresh(0);
  expect(voices[0].volume).toBeCloseTo(NARRATION.volume * 0.4, 5);
  expect(tracks[0].volume).toBeLessThan(loud.music);
  expect(tracks[0].volume / loud.music).toBeCloseTo(0.4, 1);
  expect(localStorage.getItem(SOUND_KEYS.effectsVolume)).toBe('0.4');
  expect(SOUND.defaultVolume).toBeGreaterThan(0);
});
