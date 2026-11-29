// @vitest-environment jsdom
// src/features/story/__tests__/use-story-music.test.tsx
// The story playlist plays at the level it is given; the results page asks for the calmer one.
import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { RESULT_MUSIC_VOLUME, STORY_MUSIC_VOLUME } from '@/lib/story-music';

const made: { volume: number; started: number }[] = [];
vi.mock('@/lib/landing-music', () => ({
  LandingMusic: class {
    entry = { volume: 0, started: 0 };
    constructor(_tracks: unknown, _a: unknown, _b: unknown, volume: number) {
      this.entry.volume = volume;
      made.push(this.entry);
    }
    start() {
      this.entry.started += 1;
    }
    stop() {}
    resume() {}
    destroy() {}
  },
}));

import { useStoryMusic } from '@/features/story/use-story-music';
import { sound } from '@/lib/sound';

const tracks = [{ src: '/a.mp3', title: 'A', credit: 'x' }] as never;

describe('useStoryMusic', () => {
  test('the story uses its own level; the results page about 10%', () => {
    expect(RESULT_MUSIC_VOLUME).toBe(0.1);
    renderHook(() => useStoryMusic(true, tracks, sound));
    renderHook(() => useStoryMusic(true, tracks, sound, RESULT_MUSIC_VOLUME));
    expect(made.map(m => m.volume)).toEqual([STORY_MUSIC_VOLUME, 0.1]);
    expect(made.every(m => m.started >= 1)).toBe(true);
  });
});
