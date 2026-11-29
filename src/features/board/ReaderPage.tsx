// src/features/board/ReaderPage.tsx
// One right-hand page of the file reader: its part of the file's content (What it is, Who said it and when, How solid
// it is), on paper that takes the file's status when the stamp lands (effects.css, keyed on data-status and
// data-revealed, like the left page). The last page carries the sources' index card. A long file continues on more pages.

import type { ReactNode } from 'react';
import PortalText from '@/features/portals/PortalText';
import { deckleOf, pageStain } from '@/lib/materials';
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
}

export default function ReaderPage({ id, status, page, index, count, current, revealed, footer }: ReaderPageProps) {
  const deckle = deckleOf(`${id}-${index}`);
  const stain = pageStain(`${id}-${index}`);
  return (
    <article
      data-reader-page={index}
      data-current={current ? 'true' : undefined}
      data-status={status}
      data-revealed={revealed ? 'true' : undefined}
      aria-label={`Page ${index + 1} of ${count}`}
      hidden={!current}
      className="reader-page evidence-taped relative z-[1] px-5 pt-8 pb-10 text-ink sm:px-10 sm:pt-10"
    >
      <div aria-hidden="true" className="deckle-shadow absolute inset-0 -z-10">
        <div data-paper="plain" className={`reader-paper absolute inset-0 bg-paper ${deckle}`} />
        {stain !== null && (
          <span data-paper="stain" className="reader-stain" style={{ left: `${stain.x}%`, top: `${stain.y}%`, rotate: `${stain.turn}deg` }} />
        )}
        {status === 'legend' && <div data-paper="aged" className={`absolute inset-0 ${deckle}`} />}
      </div>
      <div className="flex flex-col gap-7">
        {page.blocks.map((block, blockIndex) => (
          <section key={`${block.heading}-${blockIndex}`}>
            <h3 className="font-voice text-xs tracking-[0.18em] text-record uppercase">{block.heading}</h3>
            <div className="mt-2 flex flex-col gap-3 font-record text-[1.0625rem] leading-[1.65] lg:text-[1.125rem]">
              {block.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} data-file-ink>
                  <PortalText text={paragraph} />
                </p>
              ))}
            </div>
          </section>
        ))}
        {footer}
      </div>
      <p aria-hidden="true" className="mt-8 text-right font-voice text-[0.75rem] tracking-[0.14em] text-ink/75 tabular-nums">
        {index + 1} / {count}
      </p>
    </article>
  );
}
