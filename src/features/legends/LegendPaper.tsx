// src/features/legends/LegendPaper.tsx
// One newspaper in the reading room. Its fixed tilt comes from the legend id, so the rack looks handled rather than random.

import type { CSSProperties, Ref } from 'react';
import { scatter } from '@/lib/desk';
import type { CaseLegend } from '@/types/case';

interface LegendPaperProps {
  legend: CaseLegend;
  caseTitle: string;
  paperRef?: Ref<HTMLButtonElement>;
  onOpen: (paper: HTMLButtonElement) => void;
}

export default function LegendPaper({ legend, caseTitle, paperRef, onOpen }: LegendPaperProps) {
  const tilt = scatter(legend.id, 2.4, 0);
  return (
    <button
      ref={paperRef}
      type="button"
      data-ui-sound="off"
      data-legend-paper={legend.id}
      data-flip-id={`legend-${legend.id}`}
      onClick={event => onOpen(event.currentTarget)}
      style={{ '--legend-tilt': `${tilt.rotate}deg` } as CSSProperties}
      className="legend-rack-paper relative block w-full overflow-hidden border border-ink/20 px-5 pt-5 pb-6 text-left text-ink outline-none"
    >
      <span aria-hidden="true" className="legend-paper-fold absolute inset-x-0 top-0 h-5" />
      <span className="relative block">
        {/* This is intentionally invented. The source stays in the italic line below, never in the masthead. */}
        <span data-legend-masthead="true" className="block font-legend text-[1.7rem] leading-none tracking-[0.025em]">
          THE LEGEND
        </span>
        <span className="mt-1 block font-voice text-[0.625rem] leading-none tracking-[0.14em] text-ink/75 uppercase">{caseTitle}</span>
        <span className="mt-5 block font-record text-[1.4rem] leading-[1.02]">{legend.title}</span>
        <span className="mt-3 block font-record text-[0.9375rem] leading-snug text-ghost-ink italic">{legend.asToldIn}</span>
        <span className="mt-5 block border-t border-ink/15 pt-3 font-voice text-[0.6875rem] tracking-[0.12em] text-ink/65 uppercase">
          Read the telling
        </span>
      </span>
    </button>
  );
}
