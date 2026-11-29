// src/features/board/FileDocument.tsx
// The left page of the open file (the reader): a sheet of paper held by a paper clip, with the file's number, its
// title, its status stamp, "Could support" (the theories it points to) and links to related files. The content lives
// on the right pages (FileBook.tsx). It starts as plain paper. When the stamp lands (OpenFile sets data-revealed on the
// sheet), the paper becomes its status (effects.css):
//   Record: crisp official paper, a letterhead in record ink, and an embossed seal beside the stamp.
//   Disputed: the stamp lands smudged and a little crooked.
//   Legend: the paper yellows and turns faintly see-through, the ink fades to ghost ink, and the pen writes
//   "You almost believed this." at the foot.
// Whatever follows (the question, the links) is passed in as children. Motion is applied from outside.

import type { ReactNode, Ref } from 'react';
import Nib from '@/components/Nib';
import Stamp from '@/components/Stamp';
import { Link } from 'react-router-dom';
import { STAMP_NOTE } from '@/lib/ui-copy';
import { STATUS_LABEL, fileNumber } from '@/lib/case-files';
import { paperMarks } from '@/lib/materials';
import type { Case, Evidence } from '@/types/case';

interface FileDocumentProps {
  evidence: Evidence;
  /** e.g. "07". */
  number: string;
  headingRef: Ref<HTMLHeadingElement>;
  /** Already shown as its status: a file opened before. Otherwise OpenFile reveals it when the stamp lands. */
  revealed: boolean;
  /** The case, for the related files' numbers and the board's address. */
  caseData: Case;
  /** Files like this one (reader's "Related files"), and the board's path for their links. */
  related: Evidence[];
  /** The related files are shown elsewhere (on their own sheet), so not on this page. */
  relatedAside?: boolean;
  board: string;
  children?: ReactNode;
}

/** A paper clip, drawn: one wire bent into two loops. */
function PaperClip() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 72"
      className="pointer-events-none absolute -top-6 left-8 h-[3.75rem] w-5 rotate-[6deg] text-muted drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 22 V54 a5 5 0 0 0 10 0 V12 a8 8 0 0 0 -16 0 V58 a10 10 0 0 0 20 0 V26" />
    </svg>
  );
}

/** The record's seal: two rings in record ink around an eight-pointed star, pressed into the paper. */
function RecordSeal() {
  const star = Array.from({ length: 16 }, (_, index) => {
    const angle = (Math.PI * index) / 8 - Math.PI / 2;
    const radius = index % 2 === 0 ? 11 : 4.6;
    return `${(28 + radius * Math.cos(angle)).toFixed(2)},${(28 + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
  return (
    <svg aria-hidden="true" viewBox="0 0 56 56" className="record-seal h-12 w-12 text-record sm:h-14 sm:w-14">
      <circle cx="28" cy="28" r="25.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="28" cy="28" r="21.5" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1.4 1.8" />
      <circle cx="28" cy="28" r="17" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="0.8" />
      <polygon points={star} fill="currentColor" fillOpacity="0.75" />
    </svg>
  );
}

/** The related files: links to the files that share the most theories with this one. */
export function RelatedFiles({ related, caseData, board }: { related: Evidence[]; caseData: Case; board: string }) {
  if (related.length === 0) {
    return null;
  }
  return (
    <nav data-file="related" aria-labelledby="file-related" className="mt-6">
      <h3 id="file-related" className="font-voice text-xs tracking-[0.18em] text-ink/75 uppercase">
        Related files
      </h3>
      <ul className="mt-1.5 flex flex-col gap-1 font-record text-[1rem] leading-snug">
        {related.map(file => (
          <li key={file.id}>
            <Link
              to={`${board}/${file.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[0.12em] text-record underline decoration-record/45 underline-offset-[0.2em] hover:decoration-record focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass lg:min-h-0"
            >
              <span className="font-voice text-[0.75rem] text-ink/75 tabular-nums">{fileNumber(caseData.evidence.findIndex(item => item.id === file.id))}</span>
              {file.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function FileDocument({ evidence, number, headingRef, revealed, caseData, related, relatedAside = false, board, children }: FileDocumentProps) {
  const marks = paperMarks(evidence.id);
  return (
    <div data-file="document" className="relative">
      <article
        data-file="sheet"
        data-status={evidence.status}
        data-revealed={revealed ? 'true' : undefined}
        aria-labelledby="file-title"
        // A disputed sheet keeps room at its foot, where the second sheet overlaps it.
        className={`relative z-[1] px-5 pt-8 text-ink sm:px-10 sm:pt-10 ${
          evidence.status === 'record' ? 'rounded-none' : 'rounded-[2px]'
        } ${evidence.status === 'disputed' ? 'pb-12 sm:pb-14' : 'pb-8'}`}
      >
        {/* The paper itself, under the text: plain at first; a legend's yellows into the aged sheet. A whole sheet of
            old paper, no torn edge; some sheets carry a water ring. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 shadow-[0_2px_6px] shadow-black/35">
          <div data-paper="plain" className="reader-paper absolute inset-0 rounded-[inherit]" />
          {evidence.status === 'legend' && <div data-paper="aged" className="absolute inset-0 rounded-[inherit]" />}
          {marks.ring !== null && <span data-paper="ring" className="paper-ring" style={{ left: `${marks.ring.x}%`, top: `${marks.ring.y}%` }} />}
        </div>
        <PaperClip />

        <div className="flex items-start justify-between gap-4">
          {/* The nib that writes the title on a first opening is placed in this positioned box. */}
          <div className="relative">
            <p
              data-file="number"
              className="inline-block border-b border-transparent pb-1 font-voice text-[0.8125rem] tracking-[0.18em] text-ink/75 tabular-nums"
            >
              File {number}
            </p>
            <h2
              id="file-title"
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 font-legend text-[clamp(2rem,1.5rem+2vw,3rem)] leading-[1.02] text-balance outline-none"
            >
              {evidence.title}
            </h2>
            <Nib attribute="data-file-nib" />
          </div>
          {/* The stamp, and for a record the seal pressed in just below it. */}
          <div className="flex shrink-0 flex-col items-end gap-1.5 pt-1">
            <div data-file="stamp">
              <Stamp label={STATUS_LABEL[evidence.status]} tone={evidence.status} size="lg" />
            </div>
            {evidence.status === 'record' && (
              <span data-file="seal" className="mr-3 inline-block">
                <RecordSeal />
              </span>
            )}
            {/* The app's word on the stamp, typed under it as it lands (a legend's is written at the foot instead). */}
            {evidence.status !== 'legend' && (
              <p data-file="stamp-note" className="max-w-[11rem] text-right font-voice text-[0.75rem] leading-snug text-ink/80">
                {STAMP_NOTE[evidence.status]}
              </p>
            )}
          </div>
        </div>

        <section data-file="could-support" aria-labelledby="file-could-support" className="mt-6">
          <h3 id="file-could-support" className="font-voice text-xs tracking-[0.18em] text-record uppercase">
            Could support
          </h3>
          <p data-file-ink className="mt-1.5 font-record text-[1.0625rem] leading-[1.6] lg:text-[1.125rem]">{evidence.couldSupport ?? evidence.reading.note}</p>
        </section>

        {/* Legend: once the ink has drained, the pen writes the app's word at the foot of the page. */}
        {evidence.status === 'legend' && (
          <div className="relative mt-5 text-right">
            <p data-file="legend-pen" className="inline-block font-record text-[1.125rem] text-ink italic">
              {STAMP_NOTE.legend}
            </p>
            <Nib attribute="data-file-pen" />
          </div>
        )}

        {!relatedAside && <RelatedFiles related={related} caseData={caseData} board={board} />}
      </article>

      {/* The pin question and the links sit on their own sheet, so no text is ever on the scorched mount. */}
      {children !== undefined && (
        <div data-file="desk-notes" className="evidence-aged relative mt-5 rounded-[2px] bg-paper pt-1 pb-6 text-ink">
          {children}
        </div>
      )}
    </div>
  );
}
