// src/features/board/ReaderPage.tsx
// One right-hand page of the file reader: its part of the file's content (What it is, Who said it and when, How solid
// it is), on paper that takes the file's status when the stamp lands (effects.css, keyed on data-status and
// data-revealed, like the left page). The last page carries the sources' index card. A long file continues on more pages.

import type { ReactNode } from 'react';
import PortalText from '@/features/portals/PortalText';
import { pageStain } from '@/lib/materials';
import { READER_CLASSES } from '@/features/board/reader-measure';
import type { ReaderPage as Page } from '@/lib/reader-pages';
import type { EvidenceStatus } from '@/types/case';

interface ReaderPageProps {
  id: string;
  status: EvidenceStatus;
  page: Page;
  /** 0-based. */
  index: number;
  count: number;
  current: boolean;
  revealed: boolean;
  /** Under the text of the last page: the sources. */
  footer?: ReactNode;
  /** A sheet of the pin question or the links, in place of text. */
  notes?: ReactNode;
}

export default function ReaderPage({ id, status, page, index, count, current, revealed, footer, notes }: ReaderPageProps) {
  const stain = pageStain(`${id}-${index}`);
  return (
    <article
      data-reader-page={index}
      data-current={current ? 'true' : undefined}
      data-status={status}
      data-revealed={revealed ? 'true' : undefined}
      aria-label={`Page ${index + 1} of ${count}`}
      hidden={!current}
      className={READER_CLASSES.article}
    >
      {/* A whole sheet of old paper: no torn edge, no burnt border. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 shadow-[0_2px_6px] shadow-black/35">
        <div data-paper="plain" className="reader-paper absolute inset-0" />
        {stain !== null && (
          <span
            data-paper="stain"
            className="reader-stain"
            style={{
              left: `${stain.x}%`,
              top: `${stain.y}%`,
              rotate: `${stain.turn}deg`,
            }}
          />
        )}
        {status === 'legend' && <div data-paper="aged" className="absolute inset-0" />}
      </div>
      <div className={READER_CLASSES.stack}>
        {page.blocks.map((block, blockIndex) => (
          <section key={`${block.heading}-${blockIndex}`}>
            <h3 className={READER_CLASSES.heading}>{block.heading}</h3>
            <div className={READER_CLASSES.body}>
              {block.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} data-file-ink>
                  <PortalText text={paragraph} />
                </p>
              ))}
            </div>
          </section>
        ))}
        {notes}
        {footer}
      </div>
      <p aria-hidden="true" className={READER_CLASSES.count}>
        {index + 1} / {count}
      </p>
    </article>
  );
}
