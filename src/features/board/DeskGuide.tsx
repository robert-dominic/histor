// src/features/board/DeskGuide.tsx
// The desk's guide, "How to investigate": four plain sentences for every case (read in any order, what the stamps
// mean, pinning is optional, when the case can be closed), simply there when the card opens, with no typing. It is the first thing the player sees every time they
// arrive on the desk, until they close it. Its text scrolls; a footer that is always in view holds the "Don't show
// this again" tickbox (remembered in localStorage) and the "START INVESTIGATING" stamp. A small "?" in the corner opens it again any time. It always opens at the top.
// The one number in it, how many files close the case, comes from the case data.
// A dialog: the focus stays inside, Escape closes it and gives the focus back to the button.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import gsap from 'gsap';
import { emitStoryEvent } from '@/lib/story-events';
import { useGSAP } from '@gsap/react';
import { numberWord } from '@/features/board/hints';
import { isDeskGuideOff, markDeskGuideSeen, setDeskGuideOff } from '@/lib/desk-guide-seen';
import { MOTION_QUERIES, QUICK_OUT, tween } from '@/lib/motion';
import CaseCard from '@/components/CaseCard';
import StampButton from '@/components/StampButton';

gsap.registerPlugin(useGSAP);


interface DeskGuideProps {
  caseId: string;
  /** The case's number, stamped at the top of the card (`Case.caseNumber`). */
  caseNumber: string;
  /** The case's own first sentence (`Case.deskGuideIntro`). The guide's text is now the same for every case, so it is not shown. */
  intro?: string;
  /** How many files must be opened to close the case. */
  threshold: number;
  /** Open from the start: the player has just arrived on the desk, and has not asked for it to stay closed. */
  startOpen: boolean;
  /** Told once it has opened by itself, so it does not open again until the next arrival. */
  onShown?: () => void;
}

export default function DeskGuide({ caseId, caseNumber, threshold, startOpen, onShown }: DeskGuideProps) {
  // Every arrival on the desk: the guide is the first thing the player sees, until they close it.
  const [open, setOpen] = useState(startOpen);
  const [off, setOff] = useState(() => isDeskGuideOff(caseId));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      markDeskGuideSeen(caseId);
    }
  }, [open, caseId]);
  // Its sound: a page flip as it opens (a softer one as it starts to close, in `close`).
  useEffect(() => {
    if (open) {
      emitStoryEvent({ type: 'guide', open: true });
    }
  }, [open]);
  // Opening by itself on arrival happens once per arrival.
  useEffect(() => {
    if (startOpen) {
      onShown?.();
    }
    // Only the first render's value: an arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Closes the guide: it fades out (quicker than it came in), and the focus goes back to the button at once. */
  const close = () => {
    buttonRef.current?.focus();
    const overlay = overlayRef.current;
    if (overlay === null || typeof window.matchMedia !== 'function') {
      emitStoryEvent({ type: 'guide', open: false });
      setOpen(false);
      return;
    }
    if (closingRef.current) {
      return;
    }
    emitStoryEvent({ type: 'guide', open: false });
    closingRef.current = true;
    gsap.to(overlay, {
      opacity: 0,
      ...QUICK_OUT,
      onComplete: () => {
        closingRef.current = false;
        setOpen(false);
      },
    });
  };

  // It opens at the top: the focus goes to its heading (not the Close button at the bottom, which would scroll the
  // panel down to it), and its scroll is reset.
  useEffect(() => {
    if (open) {
      if (panelRef.current !== null) {
        panelRef.current.scrollTop = 0;
      }
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useGSAP(
    () => {
      const panel = panelRef.current;
      if (!open || panel === null || typeof window.matchMedia !== 'function') {
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES, context => {
        const reduced = context.conditions?.reduced === true;
        // The card fades (and, with motion, grows a little) in; its text is simply there, never typed.
        const timeline = gsap.timeline();
        timeline.fromTo(panel, reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, ...tween('hover') });
        return () => {
          timeline.kill();
        };
      });
    },
    { dependencies: [open] }
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || panelRef.current === null) {
      return;
    }
    // The focus stays inside, on its controls.
    const stops = [...panelRef.current.querySelectorAll<HTMLElement>('input, button')];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    event.preventDefault();
    const next = event.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length;
    stops[next]?.focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="How the desk works"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-ui-sound="off"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-11 place-items-center rounded-full border border-brass bg-night font-voice text-lg text-brass shadow-lg shadow-black/50 transition-[scale,background-color,color] duration-150 ease-out hover:bg-brass hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass active:scale-[0.97] lg:right-6 lg:bottom-6"
      >
        ?
      </button>
      {open && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-[45] grid place-items-center bg-night/80 px-4"
          onKeyDown={handleKeyDown}
          onPointerDown={event => {
            if (event.target === event.currentTarget) {
              close();
            }
          }}
        >
          <CaseCard
            caseNumber={caseNumber}
            panelRef={panelRef}
            wrapClassName="max-w-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="desk-guide-title"
            data-hint="guide"
            data-lenis-prevent
            className="flex max-h-[88svh] flex-col !overflow-hidden !p-0"
          >
            {/* The text scrolls, under the case number's stamp; the footer below never does. */}
            <div data-guide="text" data-lenis-prevent className="thin-scroll mt-12 min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 pt-2 pb-4 sm:mt-14 sm:px-14">
            <h2 ref={headingRef} id="desk-guide-title" tabIndex={-1} className="font-legend text-3xl leading-none outline-none">
              How to investigate
            </h2>
            {/* Plain sentences, simply there when the card opens: no typing. */}
            <div data-guide="body" className="mt-4 flex flex-col gap-3.5 font-record text-[1.0625rem] leading-normal">
              <p>Read the case files in any order. Follow your curiosity.</p>
              <p>
                Each file has a stamp. Record: written down at the time. Disputed: real, but people disagree on what it
                means. Legend: made up or added later.
              </p>
              <p>If a file makes you think of a theory, you can pin it there. You don't have to. Pinning only helps you keep track.</p>
              <p>When you've read {numberWord(threshold)} files, you can close the case and give your verdict.</p>
            </div>
            </div>
            {/* The footer: always in view. */}
            <div data-guide="footer" className="flex flex-col items-center justify-between gap-4 border-t border-ink/20 px-7 py-4 sm:flex-row sm:px-14">
              <label className="toggle-row flex cursor-pointer font-voice text-[0.9375rem]">
                <input
                  type="checkbox"
                  data-guide="dont-show"
                  checked={off}
                  onChange={event => {
                    setOff(event.target.checked);
                    setDeskGuideOff(caseId, event.target.checked);
                  }}
                  className="size-4 accent-[var(--color-record)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-record"
                />
                <span className="toggle-text">Don’t show this again</span>
              </label>
              <StampButton buttonRef={closeRef} onPress={close} className="!text-[1rem]">
                Start investigating
              </StampButton>
            </div>
          </CaseCard>
        </div>
      )}
    </>
  );
}
