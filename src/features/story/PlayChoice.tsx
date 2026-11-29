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
import { finishOnPress } from '@/lib/skip-typing';
import { pauseSmoothScroll, resumeSmoothScroll } from '@/lib/smooth-scroll';
import { sound, useSoundChannel } from '@/lib/sound';
import { emitStoryEvent } from '@/lib/story-events';
import { loadStoryMode, saveStoryMode } from '@/lib/story-mode';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';

gsap.registerPlugin(useGSAP);

export type PlayMode = 'play' | 'read';

interface PlayChoiceProps {
  /** The case's title, written by the pen. */
  title: string;
  /** The case's number, stamped at the top of the card (`Case.caseNumber`). */
  caseNumber: string;
  onChoose: (mode: PlayMode) => void;
}

export default function PlayChoice({ title, caseNumber, onChoose }: PlayChoiceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const readRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<HTMLInputElement>(null);
  const choosingRef = useRef(false);
  // The switch is the engine's own state: it takes effect at once and always matches the header's button.
  const { on: soundOn } = useSoundChannel('effects');
  const setSoundOn = (on: boolean) => sound.setOn('effects', on);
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
        timeline.fromTo(wrapRef.current, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, ...tween('paper.lift') }, 0);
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
        // A click or tap anywhere on the modal finishes all the typing at once.
        const stopSkip = finishOnPress(rootRef.current, timeline);
        return () => {
          stopSkip();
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
      <CaseCard
        caseNumber={caseNumber}
        wrapRef={wrapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="play-choice-title"
        data-choice="panel"
        className="text-center"
      >
        <h2 id="play-choice-title" className="font-legend text-[clamp(2.5rem,1.8rem+3vw,4.25rem)] leading-none">
          <span className="sr-only">{title}</span>
          <span aria-hidden="true" className="relative inline-block">
            <span data-choice="title">{title}</span>
          </span>
        </h2>
        <p className="mx-auto mt-5 max-w-[30rem] font-voice text-[1.0625rem] leading-normal">
          <span className="sr-only">The real story, as the record tells it. Let it play, or read it at your own pace.</span>
          <span aria-hidden="true" data-choice="line">
            The real story, as the record tells it. Let it play, or read it at your own pace.
          </span>
        </p>
        {/* Two equal stamp buttons in one row; stacked only under 520px. */}
        <div data-choice="buttons" className="mt-9 flex flex-col items-stretch justify-center gap-5 min-[520px]:flex-row min-[520px]:gap-6">
          <StampButton
            buttonRef={playRef}
            data-story-control=""
            data-last={String(last === 'play')}
            onPress={() => choose('play')}
            className="min-[520px]:flex-1 !text-[1rem] sm:!text-[1.0625rem]"
          >
            Play the story
          </StampButton>
          <StampButton
            buttonRef={readRef}
            data-story-control=""
            data-last={String(last === 'read')}
            onPress={() => choose('read')}
            className="min-[520px]:flex-1 !text-[1rem] sm:!text-[1.0625rem]"
          >
            Read at my own pace
          </StampButton>
        </div>
        <div data-choice="sound" className="mt-7 flex items-center justify-center gap-7">
          <SoundSwitch label="Sound" inputRef={soundRef} checked={soundOn} onChange={setSoundOn} />
        </div>
      </CaseCard>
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
    <label className="toggle-row inline-flex cursor-pointer font-voice text-[0.8125rem] tracking-[0.12em] text-ink uppercase">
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
        className="toggle-track relative h-4 w-7 rounded-full border border-ink/60 transition-colors duration-150 ease-out peer-checked:border-rust peer-checked:bg-rust/25 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:top-[2px] after:left-[2px] after:size-2.5 after:rounded-full after:bg-ink/70 after:transition-[translate,background-color] after:duration-150 after:ease-out peer-checked:after:translate-x-3 peer-checked:after:bg-rust"
      />
      <span className="toggle-text">{label}</span>
    </label>
  );
}
