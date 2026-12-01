// src/features/legends/LegendDialog.tsx
// The full newspaper. It keeps focus inside, returns that focus to its rack paper when closed, and lets adjacent papers
// replace it without leaving the reading room.

import { useEffect, useId, useRef, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import LegendRecord from '@/features/legends/LegendRecord';
import type { CaseLegend } from '@/types/case';

const TAB_STOPS = 'a[href], button:not(:disabled), [tabindex="0"]';

interface LegendDialogProps {
  caseId: string;
  caseTitle: string;
  legends: readonly CaseLegend[];
  index: number;
  paperRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export default function LegendDialog({ caseId, caseTitle, legends, index, paperRef, onClose, onPrevious, onNext }: LegendDialogProps) {
  const legend = legends[index];
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  // Escape and Tab are heard at document level, so keyboard input from every control and the scrollable paper stays
  // inside this modal dialog.
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      const panel = panelRef.current;
      if (panel === null) {
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const stops = [...panel.querySelectorAll<HTMLElement>(TAB_STOPS)];
      if (stops.length === 0) {
        event.preventDefault();
        return;
      }
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const bindPaperRef = (element: HTMLDivElement | null) => {
    panelRef.current = element;
    paperRef.current = element;
  };

  return (
    <div data-legends="dialog-root" className="fixed inset-0 z-[60] grid place-items-center px-3 py-3 sm:px-6 sm:py-6">
      <div aria-hidden="true" data-legends="backdrop" className="absolute inset-0 bg-night/85" onClick={onClose} />
      <div
        ref={bindPaperRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-legends="paper"
        data-legend-dialog-paper={legend.id}
        data-flip-id={`legend-${legend.id}`}
        className="legend-reading-paper relative z-10 flex h-[88svh] w-[min(80vw,60rem)] max-w-[60rem] flex-col overflow-hidden border border-ink/25 text-ink outline-none"
      >
        <header className="relative shrink-0 border-b border-ink/20 px-6 pt-7 pb-5 sm:px-10 sm:pt-9">
          <span aria-hidden="true" className="legend-paper-fold absolute inset-x-0 top-0 h-6" />
          <div className="flex items-start justify-between gap-5">
            <div>
              {/* The masthead is always Histor's invented paper, never the publication named below. */}
              <p data-legend-masthead="true" className="font-legend text-[clamp(2rem,1.3rem+2vw,3.25rem)] leading-none tracking-[0.025em]">THE LEGEND</p>
              <p className="mt-1.5 font-voice text-[0.6875rem] tracking-[0.15em] text-ink/70 uppercase">{caseTitle}</p>
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close legend"
              onClick={onClose}
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink/75 transition-[scale,color,background-color] duration-150 ease-out hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-brass active:scale-[0.97]"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-5">
                <path d="m3 3 10 10M13 3 3 13" />
              </svg>
            </button>
          </div>
          <h1 id={titleId} className="mt-6 max-w-[45rem] font-record text-[clamp(2rem,1.55rem+1.7vw,3.5rem)] leading-[0.98] text-balance">{legend.title}</h1>
          <p className="mt-3 font-record text-[1.0625rem] leading-snug text-ghost-ink italic">{legend.asToldIn}</p>
        </header>

        <div ref={scrollRef} data-lenis-prevent className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-8 sm:px-10 sm:py-10">
          <article className="mx-auto max-w-[43rem]">
            <div className="legend-reading-copy font-record text-[1.125rem] leading-[1.72] text-ghost-ink">
              {legend.body.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            </div>
            <LegendRecord key={legend.id} legend={legend} scrollRoot={scrollRef} />
          </article>
        </div>

        <footer className="shrink-0 border-t border-ink/20 px-6 py-4 sm:px-10">
          <nav aria-label="Legend navigation" className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 font-voice text-[0.8125rem] leading-snug text-ink">
            <button type="button" onClick={onPrevious} className="rounded-sm underline decoration-ink/40 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brass">
              ← Previous legend
            </button>
            <button type="button" onClick={onNext} className="rounded-sm underline decoration-ink/40 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brass">
              Next legend →
            </button>
            <Link to={`/case/${caseId}/files`} className="basis-full rounded-sm text-record underline decoration-record/45 underline-offset-4 hover:decoration-record focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brass sm:ml-auto sm:basis-auto">
              Back to the case files
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
