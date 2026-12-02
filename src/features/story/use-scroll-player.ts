// src/features/story/use-scroll-player.ts
// "Play the story" in the scrolling story: the page itself scrolls, smoothly, at a reading pace (`SCROLL_PACE`), until
// it reaches the stop (the question screen, or the foot of the page). Any scroll or touch of the reader's own, a key
// that scrolls, or a grab of the scrollbar pauses it. Space plays and pauses. One animation frame loop runs only while
// it plays; nothing runs when it is paused. Position is written with `jumpToY`, so the smooth scroller follows.
import { useCallback, useEffect, useRef, useState } from 'react';
import { tween } from '@/lib/motion';
import { jumpToY, scrollToY } from '@/lib/smooth-scroll';
import type { Narrator } from '@/lib/sound/narration';
import { NARRATION } from '@/lib/sound/levels';
import { setStoryReading } from '@/lib/story-reading';
import { SCROLL_PACE, readingSeconds } from '@/lib/story-pages';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

/** One thing the voice reads: a chapter's title or one step of its text, with its clip (null: none). */
export interface VoiceUnit {
  element: HTMLElement;
  src: string | null;
  /** The index of the chapter it belongs to. */
  chapter: number;
}

/** The voice leading the story: units in reading order, and the narrator that speaks them. */
export interface VoiceLead {
  units: () => VoiceUnit[];
  narrator: Narrator;
  /**
   * Keeps a chapter's title and text hidden while the voice has not reached it: `begin` starts the hold (the chapters up
   * to `chapter` are open), `release` opens a chapter, `end` opens everything.
   */
  gate?: { begin: (chapter: number) => void; release: (chapter: number) => void; end: () => void };
}

/** Where a unit sits when it is read: its top this share of the screen from the top. */
const READ_AT = 0.3;
/** A unit whose top is below this share of the screen (from the top) has not been read yet. */
const UNREAD_BELOW = 0.12;

const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

export interface ScrollPlayer {
  playing: boolean;
  /** Whether it plays now, read at once (for code that runs outside React's render). */
  playingNow: () => boolean;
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
  voice?: VoiceLead
): ScrollPlayer {
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const frame = useRef(0);
  const stopRef = useRef(stopAt);
  const endRef = useRef(onEnd);
  const voiceRef = useRef(voice);
  /** The voiced run now going (a new number for each; 0 when none). */
  const run = useRef(0);
  useEffect(() => {
    stopRef.current = stopAt;
    endRef.current = onEnd;
    voiceRef.current = voice;
  });

  const pause = useCallback((keepVoice = false) => {
    playingRef.current = false;
    cancelAnimationFrame(frame.current);
    if (run.current !== 0) {
      // The voice goes quiet with the page; playing again begins the step again.
      // At the end of the run it is left alone: the question's clip may already be speaking.
      run.current = 0;
      if (keepVoice !== true) {
        voiceRef.current?.narrator.stop();
      }
      voiceRef.current?.gate?.end();
    }
    setPlaying(false);
  }, []);

  /** The voice leads: for each unit, scroll to it, let it be read (the clip, or a reading time), then the next. */
  const playVoiced = useCallback(
    async (lead: VoiceLead) => {
      const mine = (run.current += 1);
      const alive = () => playingRef.current && run.current === mine;
      const units = lead.units();
      let index = units.findIndex(unit => unit.element.getBoundingClientRect().top > window.innerHeight * UNREAD_BELOW);
      if (index === -1) {
        index = units.length;
      }
      /** Scrolls to `y`. After a spoken step it may be quicker, so it fits inside the breath before the next clip. */
      const goTo = (y: number, quick = false) =>
        new Promise<void>(resolve => {
          const distance = Math.abs(y - window.scrollY);
          if (distance < 4) {
            resolve();
            return;
          }
          const duration = Math.min(1.8, Math.max(quick ? NARRATION.breath : 0.6, distance / 900));
          const timer = window.setTimeout(resolve, duration * 1000 + 300);
          scrollToY(y, {
            ease: tween('layout').ease,
            duration,
            onComplete: () => {
              window.clearTimeout(timer);
              resolve();
            },
          });
        });
      if (index < units.length) {
        lead.gate?.begin(units[index].chapter);
      }
      let opened = index < units.length ? units[index].chapter : -1;
      /** The breath after a spoken step: the scroll to the next step runs inside it. */
      let breath: Promise<void> | null = null;
      for (; index < units.length && alive(); index += 1) {
        const unit = units[index];
        const y = unit.element.getBoundingClientRect().top + window.scrollY - window.innerHeight * READ_AT;
        await Promise.all([goTo(Math.max(0, Math.min(stopRef.current(), y)), breath !== null), breath]);
        breath = null;
        if (!alive()) {
          return;
        }
        if (unit.chapter !== opened) {
          // The last clip of the chapter before has finished: the next chapter's title and text appear now.
          opened = unit.chapter;
          lead.gate?.release(opened);
        }
        let spoken = false;
        if (unit.src !== null) {
          const done = lead.narrator.play(unit.src);
          spoken = lead.narrator.current(unit.src) !== null;
          await done;
        }
        if (!alive()) {
          return;
        }
        if (spoken) {
          // A short breath, then the next step (the scroll to it runs at the same time).
          breath = wait(NARRATION.breath * 1000);
        } else {
          // No recording, or the sound is off: the step stays for about as long as it takes to read.
          await wait((readingSeconds(unit.element.textContent ?? '') + NARRATION.beat) * 1000);
        }
      }
      if (alive()) {
        await Promise.all([goTo(stopRef.current(), breath !== null), breath]);
        if (alive()) {
          pause(true);
          endRef.current();
        }
      }
    },
    [pause]
  );

  const play = useCallback(() => {
    if (!enabled || playingRef.current) {
      return;
    }
    playingRef.current = true;
    setPlaying(true);
    const lead = voiceRef.current;
    if (lead !== undefined && lead.units().some(unit => unit.src !== null)) {
      void playVoiced(lead);
      return;
    }
    let position = window.scrollY;
    let last = performance.now();
    const tick = (now: number) => {
      if (!playingRef.current) {
        return;
      }
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      const stop = stopRef.current();
      position = Math.min(stop, position + SCROLL_PACE.autoplayPxPerSecond * seconds);
      jumpToY(position);
      if (position >= stop - 0.5) {
        pause();
        endRef.current();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [enabled, pause, playVoiced]);

  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [pause, play]);

  // The face keeps away while the story reads itself.
  useEffect(() => {
    setStoryReading(playing);
    return () => setStoryReading(false);
  }, [playing]);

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

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      if (run.current !== 0) {
        run.current = 0;
        voiceRef.current?.narrator.stop();
        voiceRef.current?.gate?.end();
      }
    },
    []
  );

  const playingNow = useCallback(() => playingRef.current, []);

  return { playing, playingNow, play, pause, toggle };
}
