// src/features/board/ReaderPage.tsx
// One sheet of the reader's right-hand pile: its part of the file's content (What it is, Who said it and when, How
// solid it is) on a whole sheet of old paper. The sheets lie one on another like a small pile; the ones underneath
// show only a sliver of their edge. The sheet on top is `top`; the ones still to come are `under` (by how many); the
// ones already lifted away are `gone`. Each sheet is laid out at its final size from the first frame: the text is
// plain markup, never split or animated (OpenFile only moves the whole sheet).

import type { ReactNode } from 'react';
import PortalText from '@/features/portals/PortalText';
import { pageStain } from '@/lib/materials';
import { READER_CLASSES } from '@/features/board/reader-measure';
import type { ReaderPage as Page } from '@/lib/reader-pages';
import { Link } from 'react-router-dom';
import { fileNumber } from '@/lib/case-files';
import type { Case, Evidence, EvidenceStatus } from '@/types/case';

/** How far (px) each sheet underneath peeks out past the one above it. */
export const SHEET_PEEK = 4;
/** How many sheets underneath show their edge. */
export const SHEET_EDGES = 2;

/** The related files: one wrapping row of links under the content, on the last sheet. */
export function RelatedFiles({ related, caseData, board }: { related: Evidence[]; caseData: Case; board: string }) {
  if (related.length === 0) {
    return null;
  }
  return (
    <nav data-file="related" aria-labelledby="file-related" className={READER_CLASSES.related}>
      <h3 id="file-related" className={READER_CLASSES.relatedHeading}>
        Related files
      </h3>
      <div className={READER_CLASSES.relatedRow}>
        {related.map(file => (
          <Link key={file.id} to={`${board}/${file.id}`} className={READER_CLASSES.relatedLink}>
            <span className={READER_CLASSES.relatedNumber}>{fileNumber(caseData.evidence.findIndex(item => item.id === file.id))}</span>
            {file.title}
          </Link>
        ))}
      </div>
    </nav>
  );
}

interface ReaderPageProps {
  /** Rendered under the content when this is the last sheet. */
  footer?: ReactNode;
  id: string;
  status: EvidenceStatus;
  page: Page;
  /** 0-based. */
  index: number;
  count: number;
  /** How far this sheet is from the top of the pile: 0 on top, 1 next, and so on. Negative once lifted away. */
  depth: number;
  revealed: boolean;
}

export default function ReaderPage({ footer, id, status, page, index, count, depth, revealed }: ReaderPageProps) {
  const stain = pageStain(`${id}-${index}`);
  const gone = depth < 0;
  const under = Math.min(Math.max(depth, 0), SHEET_EDGES);
  return (
    <article
      data-reader-page={index}
      data-current={depth === 0 ? 'true' : undefined}
      data-status={status}
      data-revealed={revealed ? 'true' : undefined}
      aria-label={`Page ${index + 1} of ${count}`}
      aria-hidden={depth === 0 ? undefined : true}
      inert={depth !== 0 ? true : undefined}
      className={`${READER_CLASSES.article} overflow-hidden [grid-area:1/1]`}
      style={{
        zIndex: count - index,
        transform: under > 0 ? `translate(${under * SHEET_PEEK}px, ${under * SHEET_PEEK}px)` : undefined,
        opacity: gone || depth > SHEET_EDGES ? 0 : undefined,
        visibility: gone || depth > SHEET_EDGES ? 'hidden' : undefined,
      }}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 shadow-[0_2px_6px] shadow-black/35">
        <div data-paper="plain" className="reader-paper absolute inset-0" />
        {stain !== null && (
          <span data-paper="stain" className="reader-stain" style={{ left: `${stain.x}%`, top: `${stain.y}%`, rotate: `${stain.turn}deg` }} />
        )}
        {status === 'legend' && <div data-paper="aged" className="absolute inset-0" />}
      </div>
      <div className={READER_CLASSES.stack}>
        {page.blocks.map((block, blockIndex) => (
          <section key={`${block.heading}-${blockIndex}`}>
            <h3 className={READER_CLASSES.heading}>{block.heading}</h3>
            <div className={READER_CLASSES.body}>
              {block.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex}>
                  <PortalText text={paragraph} />
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
      {index === count - 1 && footer}
      <p aria-hidden="true" className={READER_CLASSES.count}>
        {index + 1} / {count}
      </p>
    </article>
  );
}
