// src/features/story/use-story-music.ts
// The case's story music (src/lib/story-music.ts, the tracks of its own folder): starts, fading in, once `active` (the hook has gone) and while the sound
// is on, and stops when the header's sound button turns the sound off. A reload has no gesture yet, so the browser may
// refuse the first play: the first click or key then lets it through. Nothing plays for an empty playlist.
import { useEffect } from 'react';
import { LandingMusic } from '@/lib/landing-music';
import { narrator, sound } from '@/lib/sound';
import { SOUND } from '@/lib/sound/levels';
import type { SoundEngine } from '@/lib/sound/engine';
import { STORY_MUSIC_VOLUME } from '@/lib/story-music';
import type { Track } from '@/types/case';

export function useStoryMusic(active: boolean, tracks: readonly Track[], engine: SoundEngine = sound, volume: number = STORY_MUSIC_VOLUME): void {
  useEffect(() => {
    if (!active || tracks.length === 0) {
      return;
    }
    const music = new LandingMusic(tracks, undefined, Math.random, volume, () => engine.musicScale());
    /** Plays while the sound is on, stops when it is turned off. */
    const follow = () => (engine.isOn('effects') ? music.start() : music.stop());
    follow();
    // The header's slider scales the music with everything else; under the voice it dips (and comes back).
    const unsubscribe = engine.subscribe(() => {
      follow();
      music.refresh();
    });
    const unvoice = narrator.subscribe(() => music.refresh(narrator.playing === null ? SOUND.duckOut : SOUND.duckIn));
    const retry = () => music.resume();
    window.addEventListener('pointerdown', retry, { once: true });
    window.addEventListener('keydown', retry, { once: true });
    return () => {
      unsubscribe();
      unvoice();
      window.removeEventListener('pointerdown', retry);
      window.removeEventListener('keydown', retry);
      music.destroy();
    };
  }, [active, tracks, engine, volume]);
}
