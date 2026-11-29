// src/features/story/PlayChoice.tsx
// The entry gate of a case: the first thing shown on entering it from anywhere else (the landing page, a link, the
// header), every time. A modal over a darkened screen: the case's title and one short line typed in (the typewriter's
// keys), then two big choices, "Play the story" and "Read at my own pace". The last choice is highlighted. The reader
// must choose: nothing else starts until they do, and Escape means "Read at my own pace". Its click unlocks the sound,
// so the hook that follows plays with sound. Opening it makes the click. The focus stays inside while it is open and
// goes back where it was afterwards. One small switch under the choices, "Sound". The last choice is remembered
// (`histor:story-mode`) only to be highlighted. Reduced motion: it simply appears, with no typing and no movement.
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MOTION_QUERIES, QUICK_OUT, tween } from '@/lib/motion';
import { typeElement } from '@/lib/typewriter';
import { pauseSmoothScroll, resumeSmoothScroll } from '@/lib/smooth-scroll';
import { sound } from '@/lib/sound';
import { emitStoryEvent } from '@/lib/story-events';
import { loadStoryMode, saveStoryMode } from '@/lib/story-mode';

gsap.registerPlugin(useGSAP);

export type PlayMode = 'play' | 'read';

interface PlayChoiceProps {
  /** The case's title, written by the pen. */
  title: string;
  onChoose: (mode: PlayMode) => void;
}

const LAST_CLASSES = 'border border-brass bg-brass text-night hover:bg-transparent hover:text-brass';
const OTHER_CLASSES = 'border border-night-ink/40 text-night-ink hover:border-night-ink';

const CHOICE_CLASSES =
  'inline-flex min-h-14 min-w-[14rem] items-center justify-center rounded-sm px-8 font-voice text-base tracking-[0.14em] uppercase transition-[scale,background-color,color] duration-(--motion-hover-duration) ease-(--motion-hover-ease) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass active:scale-[0.97]';

export default function PlayChoice({ title, onChoose }: PlayChoiceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const readRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<HTMLInputElement>(null);
  const choosingRef = useRef(false);
  const [soundOn, setSoundOn] = useState(() => sound.isOn('effects'));
  /** The choice made last time, highlighted. */
  const [last] = useState<PlayMode>(() => loadStoryMode()?.mode ?? 'play');

  // While it is open the page does not scroll: the story starts only once the reader has chosen. The focus goes
  // into it, and back where it was when it closes.
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    pauseSmoothScroll();
    (last === 'read' ? readRef : playRef).current?.focus({ preventScroll: true });
    emitStoryEvent({ type: 'modal', name: 'play-choice', open: true });
    return () => {
      html.style.overflow = overflow;
      resumeSmoothScroll();
      before?.focus?.({ preventScroll: true });
    };
  }, [last]);

  useGSAP(
    () => {
      if (typeof window.matchMedia !== 'function') {
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES, context => {
        if (context.conditions?.reduced === true) {
          return;
        }
        const timeline = gsap.timeline();
        timeline.fromTo('[data-choice="backdrop"]', { opacity: 0 }, { opacity: 1, ...tween('paper.lift') }, 0);
        timeline.fromTo(panelRef.current, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, ...tween('paper.lift') }, 0);
        const buttons = rootRef.current?.querySelector<HTMLElement>('[data-choice="buttons"]');
        if (buttons != null) {
          gsap.set(buttons, { opacity: 0 });
        }
        // The text types in with the typewriter's keys: the title, then the line.
        const title = typeElement(timeline, rootRef.current?.querySelector<HTMLElement>('[data-choice="title"]'), 0.25, 24);
        const line = typeElement(timeline, rootRef.current?.querySelector<HTMLElement>('[data-choice="line"]'), (title?.end ?? 0.25) + 0.15, 70);
        if (buttons != null) {
          timeline.to(buttons, { opacity: 1, ...tween('paper.lift') }, (line?.end ?? 0.5) + 0.1);
        }
        return () => {
          timeline.kill();
          title?.split.revert();
          line?.split.revert();
          if (buttons != null) {
            gsap.set(buttons, { clearProps: 'opacity' });
          }
        };
      });
    },
    { scope: rootRef }
  );

  /** The choice is made: the modal leaves quickly, then the story starts. */
  const choose = (mode: PlayMode) => {
    if (choosingRef.current) {
      return;
    }
    choosingRef.current = true;
    emitStoryEvent({ type: 'modal', name: 'play-choice', open: false });
    // This click (or key) is the gesture that may start the sound.
    sound.setOn('effects', soundOn);
    // Remembered only to highlight it next time (the modal itself shows on every entry).
    saveStoryMode({ mode, sound: soundOn });
    sound.unlock();
    const root = rootRef.current;
    if (root === null || typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches) {
      onChoose(mode);
      return;
    }
    gsap.to(root, { opacity: 0, ...QUICK_OUT, onComplete: () => onChoose(mode) });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      choose('read');
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    // The focus stays on the two choices and the sound switch.
    event.preventDefault();
    const stops = [playRef, readRef, soundRef].map(ref => ref.current).filter((element): element is HTMLButtonElement | HTMLInputElement => element !== null);
    const here = stops.indexOf(document.activeElement as HTMLButtonElement);
    stops[(here + (event.shiftKey ? stops.length - 1 : 1)) % stops.length]?.focus();
  };

  return (
    <div ref={rootRef} data-choice="root" className="fixed inset-0 z-[60] grid place-items-center px-4" onKeyDown={handleKeyDown}>
      <div aria-hidden="true" data-choice="backdrop" className="absolute inset-0 bg-night/88" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="play-choice-title"
        data-choice="panel"
        className="evidence-night-frame evidence-scorched evidence-taped relative w-full max-w-2xl rounded-[2px] border border-night-ink/15 bg-night px-6 pt-10 pb-9 text-center text-night-ink shadow-2xl shadow-black/70 sm:px-12 sm:pt-12 sm:pb-11"
      >
        <h2 id="play-choice-title" className="font-legend text-[clamp(2.5rem,1.8rem+3vw,4.25rem)] leading-none">
          <span className="sr-only">{title}</span>
          <span aria-hidden="true" className="relative inline-block">
            <span data-choice="title">{title}</span>
          </span>
        </h2>
        <p className="mx-auto mt-5 max-w-[30rem] font-voice text-[1.0625rem] leading-normal text-night-ink/90">
          <span className="sr-only">The real story, as the record tells it. Let it play, or read it at your own pace.</span>
          <span aria-hidden="true" data-choice="line">
            The real story, as the record tells it. Let it play, or read it at your own pace.
          </span>
        </p>
        <div data-choice="buttons" className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            ref={playRef}
            type="button"
            data-story-control=""
            data-ui-sound="off"
            onClick={() => choose('play')}
            data-last={String(last === 'play')}
            className={`${CHOICE_CLASSES} ${last === 'play' ? LAST_CLASSES : OTHER_CLASSES}`}
          >
            Play the story
          </button>
          <button
            ref={readRef}
            type="button"
            data-story-control=""
            data-ui-sound="off"
            onClick={() => choose('read')}
            data-last={String(last === 'read')}
            className={`${CHOICE_CLASSES} ${last === 'read' ? LAST_CLASSES : OTHER_CLASSES}`}
          >
            Read at my own pace
          </button>
        </div>
        <div data-choice="sound" className="mt-7 flex items-center justify-center gap-7">
          <SoundSwitch label="Sound" inputRef={soundRef} checked={soundOn} onChange={setSoundOn} />
        </div>
      </div>
    </div>
  );
}

/** One small switch: a track with a knob, brass when on. */
function SoundSwitch({
  label,
  inputRef,
  checked,
  onChange,
}: {
  label: string;
  inputRef: RefObject<HTMLInputElement | null>;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-row inline-flex cursor-pointer font-voice text-[0.8125rem] tracking-[0.12em] text-night-ink/80 uppercase">
      <input
        ref={inputRef}
        type="checkbox"
        role="switch"
        data-story-control=""
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="toggle-track relative h-4 w-7 rounded-full border border-night-ink/40 transition-colors duration-150 ease-out peer-checked:border-brass peer-checked:bg-brass/30 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass after:absolute after:top-[2px] after:left-[2px] after:size-2.5 after:rounded-full after:bg-night-ink/70 after:transition-[translate,background-color] after:duration-150 after:ease-out peer-checked:after:translate-x-3 peer-checked:after:bg-brass"
      />
      <span className="toggle-text">{label}</span>
    </label>
  );
}
