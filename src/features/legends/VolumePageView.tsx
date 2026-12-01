// src/features/legends/VolumePageView.tsx
// One leaf of the legends volume: the dark leather cover with its faded brass title (a phone's closed book), or a
// paper page. A paper page has its running head (the case title) at the top and its number at the foot; everything on
// it sits straight. Its content follows volume-measure.ts's structure exactly, so the measured copy breaks where it
// does. The last page is the end page, in the app's voice, with the way back to the case files.

import type { CSSProperties, ReactNode, Ref } from 'react';
import StampButton from '@/components/StampButton';
import VolumeRecord, { type RecordState } from '@/features/legends/VolumeRecord';
import { volumeClasses } from '@/features/legends/volume-measure';
import type { VolumeItem, VolumePage } from '@/lib/legend-volume';
import { VOLUME_COPY } from '@/lib/ui-copy';
import type { CaseLegend } from '@/types/case';

export type PageSide = 'left' | 'right' | 'single';

interface VolumePageViewProps {
  item: VolumeItem;
  side: PageSide;
  title: string;
  caseTitle: string;
  legends: readonly CaseLegend[];
  phone: boolean;
  /** Each legend's first printed page number, for the contents. */
  legendNumbers: readonly number[];
  recordState: (legendId: string) => RecordState;
  onRecordPlayed: (legendId: string) => void;
  onOpenLegend: (legend: number) => void;
  /** The end page's stamp: back to the case files. */
  onBackToFiles: () => void;
}

export default function VolumePageView({ item, side, title, caseTitle, legends, phone, legendNumbers, recordState, onRecordPlayed, onOpenLegend, onBackToFiles }: VolumePageViewProps) {
  if (item.kind === 'cover') {
    return (
      <div data-volume-leaf="cover" className="volume-cover absolute inset-0 grid place-items-center">
        <div className="volume-cover-panel flex flex-col items-center gap-[0.6em] px-[10%] text-center">
          <span aria-hidden="true" className="volume-cover-rule" />
          <p className="volume-cover-title font-legend leading-[1.05]">{title}</p>
          <span aria-hidden="true" className="volume-cover-rule" />
        </div>
      </div>
    );
  }
  return (
    <PaperShell number={item.number} side={side} caseTitle={caseTitle} centred={item.page.kind === 'title' || item.page.kind === 'end'}>
      <PageContent
        page={item.page}
        title={title}
        legends={legends}
        phone={phone}
        legendNumbers={legendNumbers}
        recordState={recordState}
        onRecordPlayed={onRecordPlayed}
        onOpenLegend={onOpenLegend}
        onBackToFiles={onBackToFiles}
      />
    </PaperShell>
  );
}

interface PaperShellProps {
  number: number | null;
  side: PageSide;
  caseTitle: string;
  centred?: boolean;
  children?: ReactNode;
  bodyRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
}

/** The page itself: running head, the body the text lays out in, and the page number. The probe uses it too. */
export function PaperShell({ number, side, caseTitle, centred = false, children, bodyRef, style }: PaperShellProps) {
  return (
    <article data-volume-leaf="paper" data-volume-page={number ?? undefined} data-side={side} style={style} className="volume-paper absolute inset-0 flex flex-col">
      <p className="volume-running-head shrink-0 text-center font-record text-[13px] leading-none text-volume-ink/85 italic">{caseTitle}</p>
      <div ref={bodyRef} data-volume-body="true" className={`relative min-h-0 flex-1 overflow-hidden ${centred ? 'flex flex-col justify-center' : ''}`}>
        {children}
      </div>
      <p className="volume-folio shrink-0 text-center font-record text-[13px] leading-none text-volume-ink/85 tabular-nums">{number}</p>
    </article>
  );
}

interface PageContentProps {
  page: VolumePage;
  title: string;
  legends: readonly CaseLegend[];
  phone: boolean;
  legendNumbers: readonly number[];
  recordState: (legendId: string) => RecordState;
  onRecordPlayed: (legendId: string) => void;
  onOpenLegend: (legend: number) => void;
  onBackToFiles: () => void;
}

export function PageContent({ page, title, legends, phone, legendNumbers, recordState, onRecordPlayed, onOpenLegend, onBackToFiles }: PageContentProps) {
  const classes = volumeClasses(phone);

  if (page.kind === 'title') {
    return (
      <div data-volume-title-page="true" className="flex flex-col items-center px-[4%] text-center">
        <p className="volume-title font-legend leading-[1.02] text-balance text-volume-ink">{title}</p>
        <p className="mt-4 font-record text-[17px] leading-snug text-volume-ink/85 italic">{VOLUME_COPY.bound}</p>
        <span aria-hidden="true" className="volume-title-rule my-7" />
        <p className="max-w-[26em] font-voice text-[15px] leading-[1.6] text-volume-ink">{VOLUME_COPY.note}</p>
      </div>
    );
  }

  if (page.kind === 'end') {
    return (
      <div data-volume-end-page="true" className="volume-end flex flex-col items-center px-[4%] text-center">
        <p className="font-voice text-[19px] leading-snug text-volume-ink">{VOLUME_COPY.end}</p>
        <p className="mt-3 font-voice text-[15px] leading-[1.6] text-volume-ink">{VOLUME_COPY.endRecord}</p>
        <span aria-hidden="true" className="volume-title-rule my-7" />
        <StampButton data-volume-end-action="true" onPress={onBackToFiles}>
          {VOLUME_COPY.endAction}
        </StampButton>
      </div>
    );
  }

  if (page.kind === 'contents') {
    return (
      <div className={classes.content}>
        {page.first ? <h2 className={classes.contentsHeading}>{VOLUME_COPY.contents}</h2> : <h2 className={classes.contentsContinued}>{VOLUME_COPY.contentsContinued}</h2>}
        <ol className={classes.entries}>
          {page.entries.map(index => {
            const legend = legends[index];
            if (legend === undefined) {
              return null;
            }
            return (
              <li key={legend.id}>
                {/* The turn has its own paper sound, so the app's click stays out of it. */}
                <button type="button" data-ui-sound="off" data-volume-entry={legend.id} onClick={() => onOpenLegend(index)} className={classes.entry}>
                  <span className={classes.entryRow}>
                    <span className={classes.entryTitle}>{legend.title}</span>
                    <span className={classes.leader} />
                    <span className={classes.entryNumber}>{legendNumbers[index]}</span>
                  </span>
                  <span className={classes.entryTold}>{legend.asToldIn}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const legend = legends[page.legend];
  if (legend === undefined) {
    return <div className={classes.content} />;
  }
  return (
    <div className={classes.content} data-volume-legend={legend.id}>
      {page.head && (
        <header className={classes.head}>
          {/* Histor's invented paper, always: the real publication stays in the italic line below. */}
          <p data-volume-masthead="true" className={classes.masthead}>
            The Legend
          </p>
          <p className={classes.told}>{legend.asToldIn}</p>
          <h2 className={classes.headline}>{legend.title}</h2>
        </header>
      )}
      {page.fragments.length > 0 && (
        <div className={classes.text}>
          {page.fragments.map(fragment => (
            <p
              key={`${fragment.paragraph}-${fragment.start}`}
              data-paragraph={fragment.paragraph}
              data-opens={fragment.start === 0 ? 'true' : undefined}
              data-drop={fragment.start === 0 && fragment.paragraph === 0 ? 'true' : undefined}
            >
              {fragment.text}
            </p>
          ))}
        </div>
      )}
      {page.record && <VolumeRecord legend={legend} classes={classes} state={recordState(legend.id)} onPlayed={() => onRecordPlayed(legend.id)} />}
    </div>
  );
}
