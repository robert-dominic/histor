// src/features/landing/use-landing-music.ts
// The landing header's music button: the landing's face of the one sound switch. It shows whether the app's music
// (src/lib/sound/app-music.ts) is playing, and says what in its tooltip. Pressed while the music plays, it turns the
// sound off, everything with it; pressed while it is silent, it turns the sound on, starts it, and asks for the music.
// The music is the app's, so it carries on from the page before and to the next one. The button unlocks the sound
// with its own press (data-sound-unlock="own" in LandingHeader), so a first press starts the music, never stops it.
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { RING } from '@/features/landing/music-ring';
import { music as appMusic, sound } from '@/lib/sound';
import type { AppMusic } from '@/lib/sound/app-music';
import type { SoundEngine } from '@/lib/sound/engine';
import { musicTip } from '@/lib/sound/playlist';

export function useLandingMusic(player: AppMusic = appMusic, engine: SoundEngine = sound) {
  /** The progress ring: written straight from the music's clock, never through state. */
  const ringRef = useRef<SVGCircleElement>(null);
  const subscribe = useCallback((listener: () => void) => player.onChange(listener), [player]);
  const playing = useSyncExternalStore(subscribe, () => player.playing, () => false);
  const track = useSyncExternalStore(subscribe, () => player.track, () => null);
  // While it plays, the ring fills with the current track (and starts again on the next one).
  useEffect(() => {
    if (!playing) {
      return;
    }
    const ring = ringRef.current;
    const fill = () => {
      if (ring !== null) {
        ring.style.strokeDashoffset = String(RING.circumference * (1 - player.player.progress()));
      }
    };
    gsap.ticker.add(fill);
    return () => {
      gsap.ticker.remove(fill);
      if (ring !== null) {
        ring.style.strokeDashoffset = String(RING.circumference);
      }
    };
  }, [playing, player]);
  const toggle = useCallback(() => {
    if (player.playing) {
      engine.setOn('effects', false);
      return;
    }
    player.request();
    if (engine.isOn('effects')) {
      engine.unlock();
    } else {
      engine.setOn('effects', true);
    }
  }, [player, engine]);
  return { playing, tip: musicTip(track, playing), toggle, ringRef };
}
