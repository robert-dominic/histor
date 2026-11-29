// src/features/story/use-scroll-player.ts
// "Play the story" in the scrolling story: the page itself scrolls, smoothly, at a reading pace (`SCROLL_PACE`), until
// it reaches the stop (the question screen, or the foot of the page). Any scroll or touch of the reader's own, a key
// that scrolls, or a grab of the scrollbar pauses it. Space plays and pauses. One animation frame loop runs only while
// it plays; nothing runs when it is paused. Position is written with `jumpToY`, so the smooth scroller follows.
import { useCallback, useEffect, useRef, useState } from 'react';
import { jumpToY } from '@/lib/smooth-scroll';
import { SCROLL_PACE } from '@/lib/story-pages';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

export interface ScrollPlayer {
  playing: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
}

/**
 * @param stopAt the page's y at which playing ends (read when playing, so it follows layout)
 * @param onEnd called once when it reaches the stop
 */
export function useScrollPlayer(
  enabled: boolean,
  stopAt: () => number,
  onEnd: () => void,
  /** Pixels a second at this page y, when it differs from the reading pace (a chapter card is crossed faster). */
  paceAt?: (y: number) => number | undefined
): ScrollPlayer {
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const frame = useRef(0);
  const stopRef = useRef(stopAt);
  const endRef = useRef(onEnd);
  const paceRef = useRef(paceAt);
  useEffect(() => {
    paceRef.current = paceAt;
    stopRef.current = stopAt;
    endRef.current = onEnd;
  });

  const pause = useCallback(() => {
    playingRef.current = false;
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    if (!enabled || playingRef.current) {
      return;
    }
    playingRef.current = true;
    setPlaying(true);
    let position = window.scrollY;
    let last = performance.now();
    const tick = (now: number) => {
      if (!playingRef.current) {
        return;
      }
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      const stop = stopRef.current();
      position = Math.min(stop, position + (paceRef.current?.(position) ?? SCROLL_PACE.autoplayPxPerSecond) * seconds);
      jumpToY(position);
      if (position >= stop - 0.5) {
        pause();
        endRef.current();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [enabled, pause]);

  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [pause, play]);

  // Any scroll or touch of the reader's own pauses it.
  useEffect(() => {
    if (!playing) {
      return;
    }
    // The play control's own touch is its click, not a scroll.
    const stop = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-story="play-control"]') !== null) {
        return;
      }
      pause();
    };
    const key = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) {
        pause();
      }
    };
    // A press on the page's own scrollbar lands on the root element.
    const grab = (event: Event) => {
      if (event.target === document.documentElement) {
        pause();
      }
    };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('touchmove', stop, { passive: true });
    window.addEventListener('keydown', key);
    window.addEventListener('mousedown', grab);
    return () => {
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('touchmove', stop);
      window.removeEventListener('keydown', key);
      window.removeEventListener('mousedown', grab);
    };
  }, [playing, pause]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return { playing, play, pause, toggle };
}
