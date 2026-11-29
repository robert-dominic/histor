// src/components/CaseCard.tsx
// The one modal design of the app (run C, 3), used for the play modal, the closing modal and the desk's guide: scorched
// paper with a torn edge, a coffee ring in one corner, tape across the top, and a stamped heading with the case's
// number (`Case.caseNumber`). Everything inside is the caller's. Only the case's number changes per case.
import type { HTMLAttributes, ReactNode, Ref } from 'react';

interface CaseCardProps extends HTMLAttributes<HTMLDivElement> {
  /** "CASE No. 1872-MC": stamped at the top. */
  caseNumber: string;
  /** The paper itself (the dialog), for focus and animation. */
  panelRef?: Ref<HTMLDivElement>;
  /** The layer around the paper (with the tape), which is what moves in and out. */
  wrapRef?: Ref<HTMLDivElement>;
  /** Classes for the outer layer that holds the shadow and the tape (sizing goes here). */
  wrapClassName?: string;
  children: ReactNode;
}

export default function CaseCard({ caseNumber, panelRef, wrapRef, wrapClassName = 'max-w-2xl', className = '', children, ...rest }: CaseCardProps) {
  return (
    <div ref={wrapRef} data-card="wrap" className={`case-card-wrap evidence-taped relative w-full ${wrapClassName}`}>
      <div ref={panelRef} {...rest} className={`case-card thin-scroll relative w-full px-7 pt-12 pb-9 sm:px-14 sm:pt-14 sm:pb-11 ${className}`}>
        <span aria-hidden="true" className="case-card-ring" />
        <p data-card="stamp" className="rubber-stamp case-card-stamp absolute top-5 left-6 sm:left-10">
          {caseNumber}
        </p>
        {children}
      </div>
    </div>
  );
}
