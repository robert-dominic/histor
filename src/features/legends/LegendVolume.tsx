// src/features/legends/LegendVolume.tsx
// The legends of a case, bound as one volume of old newspapers lying open on the desk: an oxblood leather binding
// with brass corners, two pages side by side (one on a phone), and nothing on the page tilted or scrolling. A case
// with no legends sends the reader back to its story.
//
// The pages are cut by measuring (volume-measure.ts) at the page's real size, again on a resize and when the fonts
// arrive, and the reader keeps their place. The cover turns open once on arrival; `?legend=<id>` opens straight at a
// legend. Turning is StPageFlip's curl (FlipBook), or a short fade under reduced motion (FadeBook).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getCaseById } from '@/cases';
import CaseHeader from '@/components/CaseHeader';
import DeskSurface from '@/features/board/DeskSurface';
import FadeBook from '@/features/legends/FadeBook';
import FlipBook, { type BookDriver } from '@/features/legends/FlipBook';
import VolumeControls from '@/features/legends/VolumeControls';
import VolumePageView, { PaperShell, type PageSide } from '@/features/legends/VolumePageView';
import type { RecordState } from '@/features/legends/VolumeRecord';
import { estimateFits, measureVolume, type VolumeRoom } from '@/features/legends/volume-measure';
import { useStoryMusic } from '@/features/story/use-story-music';
import { formatCaseYears } from '@/lib/case-years';
import {
  anchorOf,
  contentsPage,
  itemOfPage,
  legendStartPage,
  pageLabel,
  pageOfAnchor,
  paginateVolume,
  spreadOf,
  volumeItems,
  volumeSize,
  volumeSpreads,
  volumeTitle,
  type VolumeAnchor,
  type VolumeItem,
  type VolumePage,
} from '@/lib/legend-volume';
import { MOTION } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';
import { storyPlaylist } from '@/lib/story-music';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import type { Case, CaseLegend } from '@/types/case';

/** How long a resize must settle before the pages are cut again, in ms. */
const RESIZE_SETTLE = 150;
/** The longest the closed book waits for the fonts before opening anyway, in ms. */
const FONTS_WAIT = 1500;

function useViewport(): { width: number; height: number } {
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  useEffect(() => {
    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setViewport({ width: window.innerWidth, height: window.innerHeight }), RESIZE_SETTLE);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return viewport;
}

/** The fonts change every line's length: `tick` moves when more of them arrive; `ready` once the first set has. */
function useFonts(): { ready: boolean; tick: number } {
  const [fonts, setFonts] = useState(() => ({ ready: typeof document === 'undefined' || document.fonts === undefined || document.fonts.status === 'loaded', tick: 0 }));
  useEffect(() => {
    const set = document.fonts;
    if (set === undefined) {
      return;
    }
    let live = true;
    const arrived = () => live && setFonts(before => ({ ready: true, tick: before.tick + 1 }));
    const wait = window.setTimeout(() => live && setFonts(before => (before.ready ? before : { ...before, ready: true })), FONTS_WAIT);
    void set.ready.then(arrived);
    set.addEventListener?.('loadingdone', arrived);
    return () => {
      live = false;
      window.clearTimeout(wait);
      set.removeEventListener?.('loadingdone', arrived);
    };
  }, []);
  return fonts;
}

const TYPING_TARGET = 'input, textarea, select, [contenteditable="true"], [role="slider"]';

interface Book {
  items: readonly VolumeItem[];
  pages: readonly VolumePage[];
  spreads: readonly number[][];
  legends: readonly CaseLegend[];
  covers: boolean;
}

/** Where the reader is, as an item, a place in the text, and how far each legend's record has got. */
interface Place {
  items: readonly VolumeItem[];
  index: number;
  anchor: VolumeAnchor;
  records: Record<string, RecordState>;
}

/** The item that holds `anchor` in this cut of the book. */
function itemOfAnchor(anchor: VolumeAnchor, { items, pages, covers }: Book): number {
  if (anchor.kind === 'cover') {
    return covers ? 0 : itemOfPage(items, 0);
  }
  if (anchor.kind === 'back') {
    return covers ? items.length - 1 : itemOfPage(items, pages.length - 1);
  }
  return itemOfPage(items, pageOfAnchor(pages, anchor));
}

/**
 * Arriving at item `index`: the place it is in the text, and the records. A record in view for the first time plays;
 * one that was playing and is turned away from is simply shown from then on.
 */
function arrive(before: Place | null, { items, spreads, legends }: Book, index: number): Place {
  const shown = spreads[spreadOf(spreads, index)] ?? [];
  const visible = shown.flatMap(at => {
    const item = items[at];
    return item?.kind === 'paper' && item.page.kind === 'legend' && item.page.record ? [legends[item.page.legend]?.id ?? ''] : [];
  });
  const records = { ...(before?.records ?? {}) };
  for (const [legendId, state] of Object.entries(records)) {
    if (state === 'play' && !visible.includes(legendId)) {
      records[legendId] = 'shown';
    }
  }
  for (const legendId of visible) {
    records[legendId] ??= 'play';
  }
  return { items, index, anchor: anchorOf(items, shown), records };
}

interface LegendVolumeProps {
  /** A test seam for checking the redirect a valid case with no legends receives. */
  caseData?: Case;
}

export default function LegendVolume({ caseData: suppliedCase }: LegendVolumeProps) {
  const { id } = useParams();
  const entry = getCaseById(id);
  const caseData = suppliedCase ?? (entry !== undefined && !entry.sealed ? entry.data : undefined);
  const legends = caseData?.legends;
  const available = caseData !== undefined && legends !== undefined && legends.length > 0;

  useStoryMusic(available, storyPlaylist(caseData?.id));

  useEffect(() => {
    if (!available || caseData === undefined) {
      return;
    }
    emitStoryEvent({ type: 'place', place: 'legends', ambience: caseData.theme.ambience, playlists: caseData.theme.playlists });
    return () => emitStoryEvent({ type: 'place', place: 'away' });
  }, [available, caseData]);

  if (caseData === undefined || !available || legends === undefined) {
    return <Navigate to={`/case/${id ?? caseData?.id ?? ''}`} replace />;
  }
  return <Volume caseData={caseData} legends={legends} />;
}

function Volume({ caseData, legends }: { caseData: Case; legends: readonly CaseLegend[] }) {
  const [params] = useSearchParams();
  const viewport = useViewport();
  const size = volumeSize(viewport.width, viewport.height);
  const landscape = !size.phone;
  const reduced = useReducedMotion();
  const covers = !reduced;
  const fonts = useFonts();
  const title = volumeTitle(caseData.title);

  // ---- Cutting the pages: the room a page's text has, read from an invisible page at the real size.
  const probeRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<VolumeRoom>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const body = probeRef.current;
    if (body === null) {
      return;
    }
    const width = Math.floor(body.clientWidth);
    const height = Math.floor(body.clientHeight);
    setRoom(before => (before.width === width && before.height === height ? before : { width, height }));
  }, [size.pageWidth, size.pageHeight, size.phone, fonts.tick]);
  const measured = room.width > 0 && room.height > 0;
  // The cut is kept by its content, so a fonts tick that changes nothing does not rebuild the book.
  const cutKey = useMemo(
    () => JSON.stringify(measured ? measureVolume(legends, room, size.phone, size.pageWidth) : paginateVolume(legends, estimateFits(legends, size.phone))),
    // fonts.tick: the same room may lay out differently once the fonts are in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [legends, measured, room, size.phone, size.pageWidth, fonts.tick]
  );
  const pages = useMemo(() => JSON.parse(cutKey) as VolumePage[], [cutKey]);
  const items = useMemo(() => volumeItems(pages, { covers, landscape }), [pages, covers, landscape]);
  const spreads = useMemo(() => volumeSpreads(items.length, { covers, landscape }), [items.length, covers, landscape]);
  const legendNumbers = useMemo(() => legends.map((_, index) => legendStartPage(pages, index) + 1), [legends, pages]);

  // ---- The reader's place, kept as a place in the text so a new cut opens at the same words. A deep link opens at its
  // legend; a first arrival opens at the closed cover. Each arrival also starts the records it brings into view.
  const deepLegend = legends.findIndex(legend => legend.id === params.get('legend'));
  const book = { items, pages, spreads, legends, covers };
  const [place, setPlace] = useState<Place>(() =>
    arrive(null, book, itemOfAnchor(deepLegend >= 0 ? { kind: 'legend', legend: deepLegend, paragraph: 0, offset: 0 } : covers ? { kind: 'cover' } : { kind: 'page', page: 0 }, book))
  );
  let current = place;
  if (place.items !== items) {
    // Cut again: the same words, in the new pages.
    current = arrive(place, book, itemOfAnchor(place.anchor, book));
    setPlace(current);
  }
  const startItem = current.index;
  const spreadIndex = spreadOf(spreads, current.index);
  const shown = spreads[spreadIndex] ?? [];
  const onShow = useCallback(
    (index: number) => setPlace(before => (before.items === items && before.index === index ? before : arrive(before, { items, pages, spreads, legends, covers }, index))),
    [items, pages, spreads, legends, covers]
  );

  const [turning, setTurning] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const intro = covers && deepLegend < 0 && !introDone;
  const onIntroDone = useCallback(() => setIntroDone(true), []);

  const records = current.records;
  const recordState = useCallback((legendId: string): RecordState => records[legendId] ?? 'waiting', [records]);
  const onRecordPlayed = useCallback(
    (legendId: string) => setPlace(before => (before.records[legendId] === 'shown' ? before : { ...before, records: { ...before.records, [legendId]: 'shown' } })),
    []
  );

  // ---- Turning.
  const driver = useRef<BookDriver | null>(null);
  const openLegend = useCallback((legend: number) => driver.current?.go(itemOfPage(items, legendStartPage(pages, legend))), [items, pages]);
  const openContents = () => driver.current?.go(itemOfPage(items, contentsPage(pages)));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
        return;
      }
      if (event.target instanceof Element && event.target.closest(TYPING_TARGET) !== null) {
        return;
      }
      event.preventDefault();
      if (event.key === 'ArrowRight') {
        driver.current?.next();
      } else {
        driver.current?.prev();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const sideOf = (index: number): PageSide => (!landscape ? 'single' : (covers ? index % 2 === 1 : index % 2 === 0) ? 'left' : 'right');
  const renderItem = (item: VolumeItem, index: number) => (
    <VolumePageView
      item={item}
      side={sideOf(index)}
      title={title}
      caseTitle={caseData.title}
      legends={legends}
      phone={size.phone}
      legendNumbers={legendNumbers}
      recordState={recordState}
      onRecordPlayed={onRecordPlayed}
      onOpenLegend={openLegend}
    />
  );

  const first = items[shown[0] ?? 0];
  const closed = first?.kind === 'cover' ? 'front' : first?.kind === 'back' ? 'back' : 'open';
  const bookWidth = landscape ? size.pageWidth * 2 : size.pageWidth;
  const frameStyle = {
    '--page-w': `${size.pageWidth}px`,
    '--volume-edge': `${size.edge}px`,
    '--volume-cover-time': `${MOTION['book.cover'].duration}s`,
    width: bookWidth + 2 * size.edge,
    height: size.pageHeight + 2 * size.edge,
  } as CSSProperties;
  const bookProps = {
    items,
    start: startItem,
    landscape,
    pageWidth: size.pageWidth,
    pageHeight: size.pageHeight,
    renderItem,
    onShow,
    onTurning: setTurning,
    driver,
  };

  return (
    <main data-page="case" data-legends-volume="true" aria-labelledby="volume-title" className="relative isolate h-svh overflow-hidden bg-night">
      <CaseHeader caseId={caseData.id} title={caseData.title} years={formatCaseYears(caseData.year, caseData.yearEnd)} unsolved={caseData.unsolved === true} />
      <DeskSurface />
      {/* The desk lamp's one warm pool, centred behind the book. */}
      <div aria-hidden="true" data-volume="lamp" className="volume-lamp pointer-events-none fixed inset-0 -z-[5]" />
      <h1 id="volume-title" className="sr-only">
        {title}
      </h1>
      <section
        aria-roledescription="bound volume"
        aria-label={title}
        className="absolute inset-x-0 top-[var(--case-header)] bottom-0 z-[23] flex flex-col items-center justify-center gap-2 px-[10px]"
      >
        <div data-volume="frame" data-closed={closed} data-turning={turning ? 'true' : 'false'} data-landscape={landscape ? 'true' : 'false'} style={frameStyle} className="volume-frame relative shrink-0">
          <span aria-hidden="true" className="volume-board volume-board-left absolute inset-y-0 left-0">
            <span className="volume-corner volume-corner-tl" />
            <span className="volume-corner volume-corner-bl" />
          </span>
          <span aria-hidden="true" className="volume-board volume-board-right absolute inset-y-0 right-0">
            <span className="volume-corner volume-corner-tr" />
            <span className="volume-corner volume-corner-br" />
          </span>
          <div className="absolute" style={{ left: size.edge, top: size.edge }}>
            {fonts.ready && (covers ? <FlipBook {...bookProps} intro={intro} onIntroDone={onIntroDone} /> : <FadeBook {...bookProps} />)}
          </div>
          {landscape && closed === 'open' && <span aria-hidden="true" className="volume-gutter pointer-events-none absolute inset-y-[var(--volume-edge)] left-1/2" />}
        </div>
        <VolumeControls
          label={pageLabel(items, shown, pages.length)}
          canPrev={spreadIndex > 0}
          canNext={spreadIndex < spreads.length - 1}
          onPrev={() => driver.current?.prev()}
          onContents={openContents}
          onNext={() => driver.current?.next()}
        />
      </section>
      {/* The invisible page the text is measured against. */}
      <div aria-hidden="true" data-volume-probe="true" className="pointer-events-none fixed top-0 -left-[99999px] invisible" style={{ width: size.pageWidth, height: size.pageHeight, '--page-w': `${size.pageWidth}px` } as CSSProperties}>
        <PaperShell number={0} side={landscape ? 'left' : 'single'} caseTitle={caseData.title} bodyRef={probeRef} />
      </div>
    </main>
  );
}
