// src/features/legends/LegendRoom.tsx
// The legends reading room. A case may omit legends entirely; then this route sends the reader back to its story rather
// than presenting an empty archive. The seven Mary Celeste tellings hang on a wooden newspaper rack on large screens
// and stack like loose papers on smaller ones.

import { useEffect, useRef, useState, type RefCallback } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { getCaseById } from '@/cases';
import CaseHeader from '@/components/CaseHeader';
import DeskSurface from '@/features/board/DeskSurface';
import Lamp from '@/features/board/Lamp';
import LegendDialog from '@/features/legends/LegendDialog';
import LegendPaper from '@/features/legends/LegendPaper';
import { formatCaseYears } from '@/lib/case-years';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { emitStoryEvent } from '@/lib/story-events';
import { storyPlaylist } from '@/lib/story-music';
import { useStoryMusic } from '@/features/story/use-story-music';
import type { Case } from '@/types/case';

gsap.registerPlugin(useGSAP, Flip);

type FlipMoment = { id: string; state: Flip.FlipState; unfold: boolean };

interface LegendRoomProps {
  /** A test seam for checking the redirect a valid case with no legends receives. */
  caseData?: Case;
}

export default function LegendRoom({ caseData: suppliedCase }: LegendRoomProps) {
  const { id } = useParams();
  const entry = getCaseById(id);
  const caseData = suppliedCase ?? (entry !== undefined && !entry.sealed ? entry.data : undefined);
  const legends = caseData?.legends;
  const available = caseData !== undefined && legends !== undefined && legends.length > 0;
  const rootRef = useRef<HTMLElement>(null);
  const dialogPaperRef = useRef<HTMLDivElement>(null);
  const papers = useRef(new Map<string, HTMLButtonElement>());
  const flipRef = useRef<FlipMoment | null>(null);
  const returnFocusRef = useRef<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useStoryMusic(available, storyPlaylist(caseData?.id));

  useEffect(() => {
    if (!available || caseData === undefined) {
      return;
    }
    emitStoryEvent({ type: 'place', place: 'legends', ambience: caseData.theme.ambience, playlists: caseData.theme.playlists });
    return () => emitStoryEvent({ type: 'place', place: 'away' });
  }, [available, caseData]);

  useGSAP(
    () => {
      const pending = flipRef.current;
      if (pending === null) {
        return;
      }
      const target = selected === null ? papers.current.get(pending.id) : dialogPaperRef.current;
      if (target === undefined || target === null) {
        return;
      }
      flipRef.current = null;
      const reduced = typeof window.matchMedia !== 'function' || window.matchMedia(MOTION_QUERIES.reduced).matches;
      if (reduced) {
        gsap.fromTo(target, { opacity: 0 }, { opacity: 1, ...tween('hover') });
        return;
      }
      const travel = Flip.from(pending.state, { targets: target, absolute: true, ...tween('paper.move') });
      if (selected !== null && pending.unfold) {
        travel.add(gsap.fromTo(target, { scaleY: 0.96 }, { scaleY: 1, transformOrigin: '50% 0%', ...tween('paper.lift') }));
      }
      return () => travel.kill();
    },
    { scope: rootRef, dependencies: [selected], revertOnUpdate: true }
  );

  useEffect(() => {
    if (selected !== null || returnFocusRef.current === null) {
      return;
    }
    const idToFocus = returnFocusRef.current;
    returnFocusRef.current = null;
    papers.current.get(idToFocus)?.focus({ preventScroll: true });
  }, [selected]);

  if (caseData === undefined || !available || legends === undefined) {
    return <Navigate to={`/case/${id ?? caseData?.id ?? ''}`} replace />;
  }

  const setPaperRef = (legendId: string): RefCallback<HTMLButtonElement> => element => {
    if (element === null) {
      papers.current.delete(legendId);
    } else {
      papers.current.set(legendId, element);
    }
  };

  const select = (index: number, paper: HTMLElement | null, unfold: boolean) => {
    const legend = legends[index];
    if (paper === null || legend === undefined) {
      return;
    }
    emitStoryEvent({ type: 'legend-open' });
    flipRef.current = { id: legend.id, state: Flip.getState(paper), unfold };
    setSelected(index);
  };

  const close = () => {
    if (selected === null) {
      return;
    }
    const legend = legends[selected];
    const paper = dialogPaperRef.current;
    if (legend === undefined || paper === null) {
      setSelected(null);
      return;
    }
    flipRef.current = { id: legend.id, state: Flip.getState(paper), unfold: false };
    returnFocusRef.current = legend.id;
    setSelected(null);
  };

  const move = (direction: -1 | 1) => {
    if (selected === null) {
      return;
    }
    const next = (selected + direction + legends.length) % legends.length;
    select(next, dialogPaperRef.current, true);
  };

  return (
    <main ref={rootRef} data-page="case" data-legends-room="true" aria-labelledby="legends-title" className="relative isolate min-h-svh overflow-x-hidden bg-night pt-[calc(var(--case-header)+2.5rem)] pb-16">
      <CaseHeader caseId={caseData.id} title={caseData.title} years={formatCaseYears(caseData.year, caseData.yearEnd)} unsolved={caseData.unsolved === true} />
      <DeskSurface />
      <Lamp still />
      <section className="relative z-[23] mx-auto w-full max-w-[110rem] px-5 sm:px-8 lg:px-12">
        <header className="mx-auto max-w-3xl text-center text-night-ink">
          <p className="font-voice text-[0.75rem] tracking-[0.2em] text-ghost-night uppercase">The reading room</p>
          <h1 id="legends-title" className="mt-3 font-legend text-[clamp(2.75rem,2rem+3vw,5rem)] leading-none">What people told instead</h1>
          <p className="mx-auto mt-5 max-w-2xl font-record text-[1.125rem] leading-relaxed text-night-ink/85">Each paper keeps a legend whole. At its end, the record gets its say.</p>
        </header>

        <div data-legends="rack" className="legend-rack relative mx-auto mt-12 max-w-[100rem] pt-8 md:mt-16 md:pt-20">
          <div aria-hidden="true" className="legend-rack-pole legend-rack-pole-top absolute inset-x-0 top-6 hidden md:block" />
          <div aria-hidden="true" className="legend-rack-pole legend-rack-pole-bottom absolute inset-x-0 top-[15rem] hidden md:block" />
          <div className="legend-rack-papers relative grid grid-cols-1 gap-0 md:grid-cols-7 md:gap-3">
            {legends.map((legend, index) =>
              selected === index ? (
                <div key={legend.id} aria-hidden="true" data-legend-placeholder={legend.id} className="legend-rack-placeholder" />
              ) : (
                <LegendPaper key={legend.id} legend={legend} caseTitle={caseData.title} paperRef={setPaperRef(legend.id)} onOpen={paper => select(index, paper, true)} />
              )
            )}
          </div>
        </div>
      </section>
      {selected !== null && (
        <LegendDialog
          key={legends[selected].id}
          caseId={caseData.id}
          caseTitle={caseData.title}
          legends={legends}
          index={selected}
          paperRef={dialogPaperRef}
          onClose={close}
          onPrevious={() => move(-1)}
          onNext={() => move(1)}
        />
      )}
    </main>
  );
}
