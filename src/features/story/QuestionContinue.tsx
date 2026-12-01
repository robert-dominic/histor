// src/features/story/QuestionContinue.tsx
// The question screen's way on: a small "Continue" near the bottom, softly dimmed, in a thin ring that fills over the
// length of the question clip (about 4 seconds with no voice). When the ring is full the button brightens and pulses
// gently (not under reduced motion, where the ring simply shows full). It can be pressed at any time. The ring is
// written to the element on the ticker, never to React state.
import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { narrator } from '@/lib/sound';

/** Seconds the ring takes when there is no voice. */
export const CONTINUE_RING_SECONDS = 4;

interface QuestionContinueProps {
  /** The question has appeared: the ring starts to fill. */
  active: boolean;
  /** The question has been read: the ring is full. */
  ready: boolean;
  /** The question's clip, when it is being read aloud. */
  clip: string | null;
  reducedMotion: boolean;
  onContinue: () => void;
}

export default function QuestionContinue({ active, ready, clip, reducedMotion, onContinue }: QuestionContinueProps) {
  const ringRef = useRef<SVGRectElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (ring === null) {
      return;
    }
    const show = (fraction: number) => ring.setAttribute('stroke-dashoffset', String(100 * (1 - Math.min(1, Math.max(0, fraction)))));
    if (ready) {
      show(1);
      return;
    }
    show(0);
    if (!active || reducedMotion) {
      return;
    }
    const startedAt = performance.now();
    const tick = () => {
      const voice = clip !== null ? narrator.progress() : null;
      const fraction = voice !== null && voice.duration > 0 ? voice.time / voice.duration : (performance.now() - startedAt) / 1000 / CONTINUE_RING_SECONDS;
      show(Math.min(fraction, 0.99));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [active, ready, clip, reducedMotion]);

  return (
    <button
      type="button"
      data-story="question-continue"
      data-ready={ready ? 'true' : 'false'}
      onClick={onContinue}
      tabIndex={active ? 0 : -1}
      className={`absolute inset-x-0 bottom-[4svh] mx-auto grid h-12 w-36 place-items-center rounded-full font-voice text-sm tracking-[0.14em] uppercase transition-opacity duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass ${
        !active ? 'pointer-events-none opacity-0' : ready ? 'animate-pulse text-night-ink opacity-100 motion-reduce:animate-none' : 'text-night-ink/70 opacity-60 hover:opacity-90'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 144 48" className="pointer-events-none absolute inset-0 h-full w-full">
        <rect x="1" y="1" width="142" height="46" rx="23" fill="none" className="stroke-night-ink/20" strokeWidth="1" />
        <rect
          ref={ringRef}
          x="1"
          y="1"
          width="142"
          height="46"
          rx="23"
          fill="none"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100}
          strokeWidth="1.25"
          className="stroke-brass"
        />
      </svg>
      <span className="relative">Continue</span>
    </button>
  );
}
