// src/features/board/Desk.tsx
// The board: a night investigation desk under a brass lamp. Theories across the top, the case files below.
// Desktop (1024px and up) is one fixed screen that never scrolls: a compact header, the board of theories on top
// (about 55% of the height) and the floor below (about 45%), with a thread from each pinned folder to its theory.
// Below that, the phone desk: the theories swipe, and the folders list.
// Everything shown comes from the case data and the investigation.

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useInvestigation } from '@/app/InvestigationProvider';
import CloseStamp from '@/features/board/CloseStamp';
import DeskGuide from '@/features/board/DeskGuide';
import DeskHints from '@/features/board/DeskHints';
import DeskHintsProvider from '@/features/board/DeskHintsProvider';
import DeskSurface from '@/features/board/DeskSurface';
import Floor from '@/features/board/Floor';
import type { DragSource, DropOutcome } from '@/features/board/drag';
import { createDeskDrag } from '@/features/board/use-desk-drag';
import Pile from '@/features/board/Pile';
import SetAsideTray from '@/features/board/SetAsideTray';
import Lamp from '@/features/board/Lamp';
import TheoryBoard, { type DeskSlips } from '@/features/board/TheoryBoard';
import type { DeskOutlet } from '@/features/board/desk-outlet';
import { carryOut } from '@/features/board/pile';
import type { SlipReading } from '@/features/board/HangingTab';
import { Flip, clearFlight, deskLayoutSettled, flightFor, pendingFlight, recordFlight, recordTabs, takeTabs } from '@/features/board/flight';
import { MOTION_QUERIES, tween } from '@/lib/motion';
import { pauseSmoothScroll, resumeSmoothScroll } from '@/lib/smooth-scroll';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/use-media-query';
import { READING_LABEL } from '@/lib/case-files';
import { buildCaseReport } from '@/lib/case-report';
import { deskLayout } from '@/lib/desk';
import { deskSplit } from '@/lib/desk-split';
import { droppedSpot, type DroppedSpot } from '@/lib/floor';
import { loadFloorPositions, saveFloorPositions } from '@/lib/floor-positions';
import { emitStoryEvent } from '@/lib/story-events';
import { isDeskGuideOff } from '@/lib/desk-guide-seen';
import Preloader from '@/features/dread/Preloader';
import { useLoading } from '@/lib/loading';
import GhostLines from '@/features/dread/GhostLines';
import LegendTwitch from '@/features/dread/LegendTwitch';

gsap.registerPlugin(useGSAP);

/**
 * The one-screen desk's top bar (polish brief, A3): `barRem` tall, `gainedRem` less than it used to be. The height it
 * gives back goes to the board, not the floor.
 */
const DESK_TOP = { barRem: 2.5, gainedRem: 1 } as const;

/** The progress line, in the app's voice. */
function progressLine(opened: number, total: number, threshold: number): string {
  const count = `${opened} of ${total} files opened.`;
  const remaining = threshold - opened;
  if (remaining > 0) {
    return `${count} Open ${remaining} more to close the case.`;
  }
  return `${count} You can close the case.`;
}

/** What the open file passes back to the desk when it pins: which file was just pinned. */
export interface PinnedState {
  pinned: string;
}

function pinnedFrom(state: unknown): string | null {
  const pinned = (state as Partial<PinnedState> | null)?.pinned;
  return typeof pinned === 'string' ? pinned : null;
}

export default function Desk() {
  return (
    <DeskHintsProvider>
      <DeskScreen />
    </DeskHintsProvider>
  );
}

function DeskScreen() {
  const { state, dispatch, caseData } = useInvestigation();
  const navigate = useNavigate();
  /** Folders the player dropped on the floor, in the order they were dropped: kept in storage, apart from the investigation. */
  const [dropped] = useState(() => loadFloorPositions(caseData.id, caseData.evidence.map(evidence => evidence.id)));
  /** "Back to the floor" from the Pin menu: the file goes back to its own spot, not to where it was last dropped. */
  const forgetFloorSpot = (id: string) => {
    if (dropped.delete(id)) {
      saveFloorPositions(caseData.id, dropped);
    }
  };
  const rememberDrop = (id: string, spot: DroppedSpot) => {
    dropped.delete(id);
    dropped.set(id, spot);
    saveFloorPositions(caseData.id, dropped);
  };
  /** Bumped when a spot changes from outside the floor's own drags (the open file), so the floor places it again. */
  const [floorVersion, setFloorVersion] = useState(0);
  /** The open file let go anywhere but a theory or the tray: it lies on the floor where it was let go. */
  const dropOnFloor = (id: string, point: { x: number; y: number }, unpin: boolean) => {
    const floor = rootRef.current?.querySelector<HTMLElement>('[data-board="floor"]');
    flushSync(() => {
      if (floor != null) {
        const origin = floor.getBoundingClientRect();
        rememberDrop(id, droppedSpot(point.x - origin.left, point.y - origin.top, { width: floor.clientWidth, height: floor.clientHeight }));
      }
      if (unpin) {
        dispatch({ type: 'UNPIN_EVIDENCE', evidenceId: id });
      }
      setFloorVersion(version => version + 1);
    });
  };
  const desktop = useMediaQuery(DESKTOP_QUERY);
  // The guide is the first thing the player sees on arriving at the desk (not on coming back from an open file),
  // unless they asked for it not to open by itself.
  const [guideOnArrival] = useState(() => !isDeskGuideOff(caseData.id));
  const [guideShown, setGuideShown] = useState(false);
  // Nothing runs behind the loader (src/lib/loading.ts): the guide, the ghost lines and the twitches wait for it.
  const loading = useLoading();
  // An open file is shown over the desk (the child route); the desk underneath cannot be reached meanwhile.
  const openId = useParams().evidenceId;
  const fileOpen = openId !== undefined;
  const rootRef = useRef<HTMLElement>(null);
  const base = `/case/${caseData.id}`;
  // Where every file lies, worked out from the investigation, never stored.
  const layout = useMemo(() => deskLayout(caseData, state), [caseData, state]);
  const canClose = layout.canClose;

  // The historians' slips. Their words come from the case report, so the desk and the report always agree.
  const readings = useMemo(() => {
    const map = new Map<string, SlipReading>();
    for (const pin of buildCaseReport(caseData, state).pins) {
      map.set(pin.evidenceId, { label: READING_LABEL[pin.reading], reading: pin.reading, note: pin.note });
    }
    return map;
  }, [caseData, state]);
  // Which slip is open: the one the user tapped on this visit to the desk, or else the file just pinned (D2).
  // Kept per visit (the location's key), so coming back from a pin opens that file's slip.
  const location = useLocation();
  const justPinned = fileOpen ? null : pinnedFrom(location.state);
  const [tapped, setTapped] = useState<{ key: string; id: string | null } | null>(null);
  const openSlip = tapped?.key === location.key ? tapped.id : justPinned;
  const slips: DeskSlips = {
    readings,
    open: openSlip,
    onToggle: id => {
      // The tabs below a slip move down or up smoothly (Flip), so record where they are before it opens or closes.
      if (rootRef.current !== null) {
        recordTabs(rootRef.current);
      }
      setTapped({ key: location.key, id: openSlip === id ? null : id });
    },
    fresh: justPinned === null ? null : { evidenceId: justPinned, token: location.key },
  };

  // An open slip stays until the user's next action anywhere else on the desk. A press is not that action yet:
  // putting the slip away on pointerdown shifts the pile under the finger before the tap completes (seen on a
  // phone), so the tap is lost. The click is the action; a key press counts at once.
  useEffect(() => {
    if (openSlip === null || fileOpen) {
      return;
    }
    const key = location.key;
    const handleAction = (event: Event) => {
      const tab = (event.target as Element | null)?.closest?.('[data-board="tab"]');
      if (tab instanceof HTMLElement && tab.dataset.evidenceId === openSlip) {
        return;
      }
      if (rootRef.current !== null) {
        recordTabs(rootRef.current);
      }
      setTapped({ key, id: null });
    };
    window.addEventListener('click', handleAction, true);
    window.addEventListener('keydown', handleAction, true);
    return () => {
      window.removeEventListener('click', handleAction, true);
      window.removeEventListener('keydown', handleAction, true);
    };
  }, [openSlip, fileOpen, location.key]);

  // ---- The split between the board and the floor, worked out floor-first, on arrival and whenever the screen changes.
  const [floorRow, setFloorRow] = useState<number | null>(null);
  const fileCount = caseData.evidence.length;
  useEffect(() => {
    const root = rootRef.current;
    if (!desktop || root === null) {
      return;
    }
    const measure = () => {
      const floor = root.querySelector<HTMLElement>('[data-board="floor"]');
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const room = root.clientHeight - (parseFloat(getComputedStyle(root).paddingTop) || 0) - DESK_TOP.barRem * rem;
      const width = floor?.clientWidth ?? 0;
      if (room <= 0 || width <= 0) {
        return;
      }
      // The floor is shared out as if the top bar were as tall as it used to be, so the height the tighter bar gives
      // back all goes to the board (polish brief, A3). The floor keeps what its labels need at 12px.
      const next = deskSplit(room - DESK_TOP.gainedRem * rem, width, fileCount, { width: 7.75 * rem, height: 6 * rem }).floorRow;
      setFloorRow(current => (current === next ? current : next));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [desktop, fileCount]);

  // The desktop desk never scrolls: the page's own scroll is off, and smooth scrolling steps aside, while it is here.
  useEffect(() => {
    if (!desktop) {
      return;
    }
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    pauseSmoothScroll();
    return () => {
      html.style.overflow = before;
      resumeSmoothScroll();
    };
  }, [desktop]);
  useGSAP(
    () => {
      if (typeof window.matchMedia !== 'function') {
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES, context => {
        const reduced = context.conditions?.reduced === true;
        // The notes settle onto the board. The pile places its own folders (Pile.tsx).
        const parts = gsap.utils.toArray<HTMLElement>('[data-board="theory"]');
        gsap.fromTo(
          parts,
          reduced ? { opacity: 0 } : { opacity: 0, y: 10 },
          { opacity: 1, y: 0, ...tween('paper.lift'), stagger: 0.03, clearProps: 'opacity,transform' }
        );
      });
    },
    { scope: rootRef }
  );

  // While a file is open, its folder has left the desk: the one on the desk is hidden. When the file closes,
  // the folder comes back, flies home from where the open file was (desktop, full motion), and takes the focus.
  useEffect(() => {
    const root = rootRef.current;
    if (openId === undefined || root === null) {
      return;
    }
    const selector = `[data-flip-id="file-${openId}"]`;
    const away = root.querySelector<HTMLElement>(selector);
    if (away !== null) {
      away.style.visibility = 'hidden';
    }
    return () => {
      if (away !== null) {
        away.style.visibility = '';
      }
      // Only a file closed from inside comes home; moving on to the next file does not.
      const flight = flightFor(openId, 'out');
      if (flight === null) {
        return;
      }
      clearFlight();
      const home = root.querySelector<HTMLElement>(selector);
      if (home === null) {
        return;
      }
      home.querySelector<HTMLElement>('[data-focus-home]')?.focus({ preventScroll: true });
      if (flight.state !== null) {
        // It flies back to its floor place or its tab (paper.move), then settles there with a small overshoot (paper.land).
        Flip.from(flight.state, {
          targets: home,
          scale: true,
          ...tween('paper.move'),
          zIndex: 30,
          onComplete: () => {
            const scale = Number(gsap.getProperty(home, 'scale')) || 1;
            gsap.fromTo(home, { scale: scale * 1.05 }, { scale, ...tween('paper.land'), onComplete: deskLayoutSettled });
          },
        });
      }
    };
  }, [openId]);

  // The tabs under a slip that opened or closed move to their new places with Flip (`layout`): nothing is pushed out
  // of the way in one step.
  useEffect(() => {
    const root = rootRef.current;
    const before = takeTabs();
    if (before === null || root === null || pendingFlight('out') !== null) {
      return;
    }
    Flip.from(before, { targets: root.querySelectorAll('[data-board="tab"]'), ...tween('layout'), onComplete: deskLayoutSettled });
  }, [openSlip]);
  // A file pinned straight from the desk (dragged onto a note while already opened) has no open file to fly home
  // from: its folder was recorded as it was let go, and flies to its tab (or the tray) as soon as it is there.
  // A flight recorded before this desk was drawn belongs to some earlier screen, not to a drop here.
  const [mountedAt] = useState(() => Date.now());
  const placesNow = layout.folders.map(folder => `${folder.evidence.id}:${JSON.stringify(folder.place)}`).join('|');
  useEffect(() => {
    const root = rootRef.current;
    const flight = pendingFlight('out');
    if (fileOpen || root === null || flight === null || flight.at < mountedAt) {
      return;
    }
    const home = root.querySelector<HTMLElement>(`[data-flip-id="file-${flight.id}"]`);
    if (home === null) {
      return;
    }
    clearFlight();
    // The other tabs, which shifted to make room or close the gap, move to their new places.
    const others = takeTabs();
    if (others !== null) {
      Flip.from(others, {
        targets: [...root.querySelectorAll<HTMLElement>('[data-board="tab"]')].filter(tab => tab !== home),
        ...tween('layout'),
        onComplete: deskLayoutSettled,
      });
    }
    if (flight.state !== null) {
      Flip.from(flight.state, {
        targets: home,
        scale: true,
        ...tween('paper.move'),
        zIndex: 30,
        onComplete: () => {
          // It lands where it now lies: a folder on the floor rests at its own place (its x and y), a tab at 0.
          const restY = Number(gsap.getProperty(home, 'y')) || 0;
          gsap.fromTo(home, { y: restY - 4 }, { y: restY, ...tween('paper.land'), onComplete: deskLayoutSettled });
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesNow]);
  /** What a folder dropped on the board, a note or the tray does. (The floor itself handles dropping on the floor.) */
  const handleFloorDrop = (id: string, outcome: DropOutcome, element: HTMLElement) => {
    if (outcome.kind === 'open') {
      recordFlight(id, 'in', element);
      navigate(`${base}/files/${id}`);
    } else if (outcome.kind === 'pin') {
      // Pinned at once, sealed or read: a sealed file stays sealed and does not count as opened. The desk flies the folder to its place, draws its thread, opens its slip.
      recordFlight(id, 'out', element);
      if (rootRef.current !== null) {
        recordTabs(rootRef.current);
      }
      dispatch({ type: 'PIN_EVIDENCE', evidenceId: id, target: outcome.target });
      emitStoryEvent({ type: 'pin', evidence: id, target: outcome.target });
      const pinned: PinnedState = { pinned: id };
      navigate(`${base}/files`, { state: pinned, replace: true });
    }
  };
  /** Where the last tab was let go, on the screen (the drop point always wins). */
  const letGoAt = useRef<{ tab: HTMLElement; box: DOMRect } | null>(null);
  /** What a tab dragged from a note or the tray does, without opening the file (Requirement 17.5 and 17.6). */
  const handleTabDrop = (tab: HTMLElement, outcome: DropOutcome) => {
    const id = tab.dataset.evidenceId ?? '';
    const root = rootRef.current;
    if (outcome.kind === 'return' || root === null) {
      gsap.to(tab, { x: 0, y: 0, scale: 1, opacity: 1, ...tween('paper.move'), overwrite: 'auto', clearProps: 'zIndex' });
      return;
    }
    // The folder flies from where it was let go, and the other tabs move to close or make room (Flip, `layout`).
    recordFlight(id, 'out', tab);
    recordTabs(root);
    if (outcome.kind === 'pin') {
      dispatch({ type: 'PIN_EVIDENCE', evidenceId: id, target: outcome.target });
      emitStoryEvent({ type: 'pin', evidence: id, target: outcome.target });
      const pinned: PinnedState = { pinned: id };
      navigate(`${base}/files`, { state: pinned, replace: true });
    } else if (outcome.kind === 'unpin') {
      // It lies on the floor exactly where it was dropped (kept inside the floor), and the desk remembers the spot.
      // `outcome` is where the tab's own transform ended, which is not a floor place: take the spot from where the
      // tab's centre was on the screen when it was let go.
      const floor = root.querySelector<HTMLElement>('[data-board="floor"]');
      const box = letGoAt.current?.tab === tab ? letGoAt.current.box : tab.getBoundingClientRect();
      letGoAt.current = null;
      const origin = floor?.getBoundingClientRect();
      if (floor != null && origin !== undefined) {
        const cx = box.left + box.width / 2 - origin.left;
        const cy = box.top + box.height / 2 - origin.top;
        rememberDrop(id, droppedSpot(cx, cy, { width: floor.clientWidth, height: floor.clientHeight }));
      }
      dispatch({ type: 'UNPIN_EVIDENCE', evidenceId: id });
    }
  };
  // On a desktop with a mouse, a tab on a note or in the tray can be picked up and put somewhere else.
  const tabsNow = layout.folders
    .filter(folder => folder.place.kind !== 'pile')
    .map(folder => `${folder.evidence.id}:${JSON.stringify(folder.place)}`)
    .join('|');
  const handleTabDropRef = useRef(handleTabDrop);
  useEffect(() => {
    handleTabDropRef.current = handleTabDrop;
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!desktop || fileOpen || root === null) {
      return;
    }
    return createDeskDrag({
      elements: [...root.querySelectorAll<HTMLElement>('[data-board="tab"]')],
      theories: caseData.theories,
      sourceOf: (tab): DragSource =>
        tab.closest('[data-board="aside"]') !== null
          ? { from: 'tray' }
          : { from: 'board', theoryId: tab.closest('[data-board="tabs"]')?.getAttribute('data-theory-id') ?? '' },
      restingScale: () => 1,
      onLift: tab => carryOut(tab, true),
      onLetGo: tab => {
        // Where it was let go, measured before the cascade takes back its clipping (which can shift the list).
        letGoAt.current = { tab, box: tab.getBoundingClientRect() };
        carryOut(tab, false);
      },
      onDrop: (tab, outcome) => handleTabDropRef.current(tab, outcome),
    });
  }, [desktop, fileOpen, tabsNow, caseData.theories]);
  /** Opening a folder: remember where it lay, so the open file can fly from there. */
  const handleClickCapture = (event: MouseEvent<HTMLElement>) => {
    const folder = (event.target as Element).closest('a[href]')?.closest<HTMLElement>('[data-flip-id][data-evidence-id]');
    const id = folder?.dataset.evidenceId;
    if (folder != null && id !== undefined) {
      recordFlight(id, 'in', folder);
    }
  };

  return (
    <>
      {/* Entering the desk: the files being recovered, while the fonts and the files' images load (landing v2 brief, 5). */}
      <Preloader label="Recovering the files…" once images={caseData.evidence.flatMap(evidence => (evidence.image === undefined ? [] : [evidence.image.src]))} />
      <main
        ref={rootRef}
        data-page="case"
        data-desk={desktop ? 'fixed' : 'scrolling'}
        inert={fileOpen}
        onClickCapture={handleClickCapture}
        aria-labelledby="board-title"
        // Floor-first: the floor gets the height its folders need at their smallest (labels at 12px), the board the
        // rest (desk-split.ts). Until it is measured, about 55/45.
        style={desktop && floorRow !== null ? { gridTemplateRows: `${DESK_TOP.barRem}rem minmax(0, 1fr) ${floorRow}px` } : undefined}
        className={
          desktop
            ? 'relative isolate grid h-svh grid-rows-[2.5rem_minmax(0,55fr)_minmax(0,45fr)] overflow-hidden bg-night pt-[var(--case-header)] text-night-ink'
            : 'relative isolate min-h-svh bg-night pt-[var(--case-header)] text-night-ink'
        }
      >
        <DeskSurface />
        {desktop ? (
          <>
            {/* The compact header: the first visit's hints and, once enough files are open, the rubber stamp that
                closes the case (it thunks in as it appears; the guide says when). No count of opened files, and no visible
                title: the one "Case files" label is over the floor (its heading stays for screen readers). Above the
                lamp's shadow, so all of it is always readable. Its height is fixed, so nothing that comes or goes in
                it (a hint, the stamp) changes the size of the board or the floor, and no folder moves. */}
            <header className="relative z-[21] flex h-10 items-center gap-x-6 px-8">
              <h2 id="board-title" className="sr-only">
                The case files
              </h2>
              {/* The board's label, on the left of the bar, level with the stamp on the right; over the notes' left edge.
                  The board's own heading is for screen readers. */}
              <p aria-hidden="true" data-desk="theories-label" className="ml-4 shrink-0 font-voice text-[0.6875rem] tracking-[0.2em] text-night-ink/65 uppercase">
                Theories
              </p>
              <div className="min-w-0 flex-1 [&_[data-hint=desk]]:mt-0 [&_[data-hint=desk]]:min-h-6">
                <DeskHints />
              </div>
              {canClose && <CloseStamp to={`${base}/verdict`} />}
            </header>
            {/* The board: above the floor, so a pile's panel can lie over it, and above the lamp's shadow, so the slate
                theories keep their full contrast (7:1 or more) wherever the lamp is. */}
            <div data-desk="board-row" className="relative z-[21] min-h-0 px-4 pb-2">
              <TheoryBoard caseData={caseData} layout={layout} filesHref={`${base}/files`} slips={slips} fitted />
            </div>
            {/* The floor, with the tray beside it. */}
            <div data-desk="floor-row" className="relative min-h-0 px-4 pb-3">
              <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_13rem] gap-4">
                {/* A small, quiet label over the floor, on its own line so it never covers a folder; above the lamp's
                    shadow. */}
                <div className="flex min-h-0 min-w-0 flex-col">
                  <p data-desk="floor-label" className="relative z-[21] h-5 shrink-0 pl-1 font-voice text-[0.6875rem] tracking-[0.2em] text-night-ink/65 uppercase">
                    Case files · {caseData.evidence.length}
                  </p>
                  <div className="relative min-h-0 flex-1">
                    <Floor
                      layout={layout}
                      filesHref={`${base}/files`}
                      theories={caseData.theories}
                      dropped={dropped}
                      droppedVersion={floorVersion}
                      onRearrange={rememberDrop}
                      onDrop={handleFloorDrop}
                    />
                    {/* The files breathe out lines of their own text, now and then (dread pass, 3). */}
                    <GhostLines evidence={caseData.evidence} paused={fileOpen || loading} />
                  </div>
                </div>
                <SetAsideTray layout={layout} filesHref={`${base}/files`} slips={slips} fitted />
              </div>
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-[90rem] px-4 pt-6 pb-16 lg:px-10 lg:pt-10">
            {/* Above the lamp's shadow: the way to close the case is always readable. */}
            <header className="relative z-[21] flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="board-title" className="font-voice text-xs tracking-[0.22em] text-ghost-night uppercase">
                The case files
              </h2>
              {canClose && <CloseStamp to={`${base}/verdict`} />}
            </header>
            <div className="relative mt-6 lg:mt-10">
              <TheoryBoard caseData={caseData} layout={layout} filesHref={`${base}/files`} slips={slips} />
              {/* The lower desk: the pile with the progress line, then the tray. */}
              <div className="relative mt-6 grid gap-6 lg:mt-12 lg:grid-cols-[1fr_17rem] lg:items-start">
                {/* min-w-0: the phone strip scrolls inside its column instead of widening it. */}
                <div className="min-w-0">
                  {/* Above the lamp's shadow, so it can always be read. */}
                  <p data-board="progress" className="relative z-[21] font-voice text-[0.9375rem] leading-snug text-night-ink tabular-nums">
                    {progressLine(layout.openedCount, caseData.evidence.length, caseData.closeThreshold)}
                  </p>
                  <DeskHints />
                  <Pile layout={layout} filesHref={`${base}/files`} />
                </div>
                <SetAsideTray layout={layout} filesHref={`${base}/files`} slips={slips} />
              </div>
            </div>
          </div>
        )}
        <Lamp />
        {/* The lamp dips when a Legend stamp lands; opened legends twitch now and then (dread pass, 5). */}
        {!loading && <LegendTwitch />}
        {/* The desk's own dark places for the face (dread pass, 4): its bottom corners, tall enough for it. */}
        {desktop && (
          <>
            <span aria-hidden="true" data-eye-zone="desk" className="pointer-events-none absolute bottom-2 left-2 h-36 w-32" />
            <span aria-hidden="true" data-eye-zone="desk" className="pointer-events-none absolute right-2 bottom-2 h-36 w-32" />
          </>
        )}
      </main>
      {!fileOpen && !loading && (
        <DeskGuide
          caseId={caseData.id}
          caseNumber={caseData.caseNumber}
          startOpen={guideOnArrival && !guideShown}
          onShown={() => setGuideShown(true)}
          intro={caseData.deskGuideIntro}
          threshold={caseData.closeThreshold}
        />
      )}
      <Outlet context={{ forgetFloorSpot, dropOnFloor } satisfies DeskOutlet} />
    </>
  );
}
