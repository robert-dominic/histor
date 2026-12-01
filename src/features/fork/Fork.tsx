// src/features/fork/Fork.tsx
// The closing modal, over the story's last chapter. Once the reader scrolls on from it (or "Play the story" has held
// on it), it rises and settles over a darkened backdrop (`paper.lift`, then `paper.land`). The app types its bold
// line, then the lines under it come in and one large button opens the case files. The focus stays inside while it
// is open; Escape, or scrolling back up, closes it and returns to the chapter. Reduced motion: it appears without
// animation. Everything shown comes from props.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { MOTION_QUERIES, QUICK_OUT, STEP, tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';
import type { Fork as ForkData } from '@/types/case';
import { typeElement, typeLetters } from '@/lib/typewriter';
import { finishOnPress } from '@/lib/skip-typing';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';

gsap.registerPlugin(useGSAP, SplitText);

/** Letters the typewriter types per second, the same rate as the legend intro's debunk. */
const TYPE_RATE = 30;
/** The body's lines are typed faster than the prompt. */
const BODY_RATE = 90;

/** What can take the focus inside the modal. */
const TAB_STOPS = 'a[href], button:not(:disabled), [tabindex="0"]';

export interface ForkProps {
  fork: ForkData;
  /** The case's number, stamped at the top of the card (`Case.caseNumber`). */
  caseNumber: string;
  /** Where "Open the case files" goes. */
  filesHref: string;
  /** A case with full retellings offers its legends volume under the main action. */
  legendsHref?: string;
  open: boolean;
  /** Escape: close it and go back to the question. */
  onClose: () => void;
}

export default function Fork({ fork, caseNumber, filesHref, legendsHref, open, onClose }: ForkProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  // Drawn while open, and until it has finished leaving.
  const [drawn, setDrawn] = useState(open);
  if (open && !drawn) {
    setDrawn(true);
  }
  const shown = drawn || open;

  // The focus goes into it when it opens. Its sound: a paper slide in, and out.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      panelRef.current?.focus({ preventScroll: true });
    }
    if (open !== wasOpen.current) {
      emitStoryEvent({ type: 'modal', name: 'fork', open });
      wasOpen.current = open;
    }
  }, [open]);

  // Opening: it rises and settles, then the prompt is typed and the choices come. Closing: a quick fade.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (root === null) {
        return;
      }
      const canQuery = typeof window.matchMedia === 'function';
      const reduced = !canQuery || window.matchMedia(MOTION_QUERIES.reduced).matches;
      if (!open) {
        if (drawn && !reduced) {
          gsap.to(root, { opacity: 0, ...QUICK_OUT, onComplete: () => setDrawn(false) });
        } else if (drawn) {
          setDrawn(false);
        }
        return;
      }
      gsap.set(root, { opacity: 1 });
      if (reduced) {
        return;
      }
      const timeline = gsap.timeline();
      timeline.fromTo('[data-fork="backdrop"]', { opacity: 0 }, { opacity: 1, ...tween('paper.lift') }, 0);
      timeline.fromTo(wrapRef.current, { opacity: 0, y: 48 }, { opacity: 1, y: -6, ...tween('paper.lift') }, 0);
      timeline.to(wrapRef.current, { y: 0, ...tween('paper.land') });
      const prompt = root.querySelector<HTMLElement>('[data-fork="prompt"]');
      let split: SplitText | null = null;
      if (prompt !== null) {
        split = SplitText.create(prompt, { type: 'words,chars', aria: 'none' });
        const letters = split.chars as HTMLElement[];
        gsap.set(letters, { opacity: 0 });
        typeLetters(timeline, letters, timeline.duration(), TYPE_RATE, (prompt.textContent ?? '').trim().length);
      }
      // The lines under it are typed in one after another, with the typewriter's keys.
      const lines = root.querySelectorAll<HTMLElement>('[data-fork="line"]');
      const splits: SplitText[] = [];
      let at = timeline.duration() + STEP.fast;
      lines.forEach(line => {
        const typed = typeElement(timeline, line, at, BODY_RATE);
        if (typed !== null) {
          splits.push(typed.split);
          at = typed.end + STEP.fast;
        }
      });
      timeline.fromTo('[data-fork="choices"]', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, ...tween('paper.lift') }, at);
      // A click or tap anywhere on the modal finishes all the typing at once.
      const stopSkip = finishOnPress(root, timeline);
      return () => {
        stopSkip();
        split?.revert();
        splits.forEach(each => each.revert());
      };
    },
    { scope: rootRef, dependencies: [open], revertOnUpdate: true }
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || panelRef.current === null) {
      return;
    }
    // The focus stays inside.
    const stops = [...panelRef.current.querySelectorAll<HTMLElement>(TAB_STOPS)];
    if (stops.length === 0) {
      event.preventDefault();
      return;
    }
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!shown) {
    return null;
  }
  return (
    <div ref={rootRef} data-fork="modal" className="fixed inset-0 z-[55] grid place-items-center px-4" onKeyDown={handleKeyDown}>
      <div aria-hidden="true" data-fork="backdrop" className="absolute inset-0 bg-black/80" />
      <CaseCard
        caseNumber={caseNumber}
        panelRef={panelRef}
        wrapRef={wrapRef}
        role="dialog"
        aria-modal="true"
        aria-label="What next"
        tabIndex={-1}
        data-fork="root"
        data-lenis-prevent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto overscroll-contain text-center outline-none"
      >
        <p className="mx-auto max-w-[34rem] font-voice text-[clamp(1.125rem,1rem+0.5vw,1.4375rem)] leading-[1.6] font-bold text-pretty">
          <span className="sr-only">{fork.prompt}</span>
          <span aria-hidden="true" data-fork="prompt">
            {fork.prompt}
          </span>
        </p>

        {fork.body !== undefined && (
          <div className="mx-auto mt-7 flex max-w-[34rem] flex-col gap-4 font-record text-[clamp(1.0625rem,1rem+0.3vw,1.25rem)] leading-[1.65]">
            {fork.body.map((paragraph, index) => (
              <p key={index} data-fork="line" className="whitespace-pre-line text-pretty">
                {paragraph}
              </p>
            ))}
          </div>
        )}
        <div data-fork="choices" className="mt-9 flex flex-col items-center justify-center gap-4">
          <StampButton data-fork="investigate" onPress={() => navigate(filesHref)}>
            {fork.investigateLabel}
          </StampButton>
          {legendsHref !== undefined && (
            <Link to={legendsHref} className="typed-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
              Or just read the legends
            </Link>
          )}
        </div>
      </CaseCard>
    </div>
  );
}
