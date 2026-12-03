// src/features/board/OpenFile.tsx
// One case file, open over the desk: the reader. An open old folder holding two fixed pages of old paper. The left
// page is always the same and never paginates: the stamp, the file's number and title, the Pin
// button and its menu, the related files and the sources' index card. The right page holds only the content (What it
// is, Who said it and when, How solid it is). What does not fit goes on more sheets, stacked like a small pile of
// papers with the edges of the sheets underneath just showing. "Next" lifts the top sheet up and a little to the
// right and fades it out (0.35s), revealing the next sheet already lying underneath; "Back" slides it down again on
// top. Only that sheet moves. Nothing scrolls inside a sheet, and no text is animated: each sheet is laid out at its
// final size and appears whole. On a phone the left page is above and the pile of sheets below, with the same
// buttons. Opening: the folder fades in and rises about 20px over 0.35s, once (reduced motion: a fade). The file
// counts as opened as it opens; after a short beat its status stamps onto it, and the app asks which theory it
// points to. Escape and a click outside close it; the desk flies the folder home. Dragged by its folder edge, it is
// pinned when let go on a theory or the tray, and anywhere else it goes back to the floor, where it was let go.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useInvestigation } from "@/app/InvestigationProvider";
import FileDocument from "@/features/board/FileDocument";
import ReaderPage, { RelatedFiles } from "@/features/board/ReaderPage";
import {
  PAGE_BUDGET,
  paginate,
  type ReaderPage as Page,
} from "@/lib/reader-pages";
import { measurePages, type PageRoom } from "@/features/board/reader-measure";
import PinHint from "@/features/board/PinHint";
import PinMenu from "@/features/board/PinMenu";
import { useDeskHints } from "@/features/board/hints";
import type { PinnedState } from "@/features/board/Desk";
import {
  Draggable,
  canDrag,
  clearHotTargets,
  dropOutcome,
  dropTargetFor,
  dropTargets,
  markHotTarget,
} from "@/features/board/drag";
import { Flip, flightFor, recordFlight } from "@/features/board/flight";
import {
  fileNumber,
  nextUnopenedId,
  pinTargetTitle,
  relatedFiles,
} from "@/lib/case-files";
import { MOTION, MOTION_QUERIES, STEP, stampHit, tween } from "@/lib/motion";
import { useDeskOutlet } from "@/features/board/desk-outlet";
import { emitStoryEvent } from "@/lib/story-events";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/use-media-query";
import type { Evidence, PinTarget, Source } from "@/types/case";

gsap.registerPlugin(useGSAP, Draggable);

/** Seconds. Opening a file happens many times: it is quick, and the stamp waits a short beat. */
const TIMING = {
  backdrop: MOTION["paper.lift"].duration,
  enter: MOTION["paper.lift"].duration,
  stampBeat: STEP.fast,
  seal: MOTION["paper.lift"].duration,
} as const;

/** The sheet on top lifts this far (px) up and to the right as it fades out, and comes back from there. */
const LIFT = { x: 16, y: -24 } as const;

/** The stamp's moments, on every opening. */
const STAMP_MOMENT = {
  /** A record's folder shakes this far, in px. */
  shake: 2,
  /** A record's ink spreads to this scale as it settles. */
  spread: 1.015,
  /** A disputed stamp lands this crooked, in degrees (effects.css keeps it so). */
  crooked: -4,
} as const;

/** The size of a closed folder (7.75rem by 6rem): what the folder shrinks to in the hand, and on the way home. */
const CLOSED = { width: 124, height: 96 } as const;

/** The cover, swung fully open (degrees); past 90 it is edge-on and gone. */
const COVER_OPEN = -180;

/** The slight resting tilt of the open folder on the desk: a few degrees, in perspective. */
const RESTING_TILT =
  "lg:[transform:perspective(1600px)_rotateX(3deg)_rotateY(-2deg)]";

/** Where a press never starts a drag: the paper, its links and buttons, and the menu. */
const NOT_A_HANDLE =
  'a, button, input, [role="menu"], [data-file="sheet"], [data-reader-page], [data-reader="controls"], [data-file="reveal"], [data-file="index-card"], [data-file="label"], [data-file="pinned-to"], h3';

/** What Tab can reach inside the open file. Menu items are reached with the arrow keys instead. */
const TAB_STOPS =
  'a[href]:not([tabindex="-1"]), button:not(:disabled):not([tabindex="-1"])';

const LINK_CLASSES =
  "inline-flex min-h-11 items-center font-voice text-sm tracking-[0.1em] uppercase underline-offset-4 transition-[color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass";

interface OpenFileProps {
  evidence: Evidence;
  index: number;
}

export default function OpenFile({ evidence, index }: OpenFileProps) {
  const { state, dispatch, caseData } = useInvestigation();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const rootRef = useRef<HTMLDivElement>(null);
  const folderRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  /** The folder's column: while it is closed it sits half a page to the left, so the closed folder is centred. */
  const shiftRef = useRef<HTMLDivElement>(null);
  /** True while the folder is closing and flying home, so nothing else is taken. */
  const closingRef = useRef(false);
  /** Set once the file has been marked opened, so a re-run of the animation never says so twice. */
  const markedRef = useRef(false);
  /** True from the moment a pin begins, so a second choice (or a waiting drop) does nothing. */
  const pinningRef = useRef(false);
  /** Always the latest `pin`, for the timeline and the key handler. */
  // Every opening plays the stamp's moment. Only where nothing can animate (no matchMedia) is a file read before shown
  // stamped at once. "Opened" is still kept for the case, as before.
  const [shownStamped] = useState(
    () =>
      typeof window.matchMedia !== "function" &&
      state.opened.includes(evidence.id),
  );
  /** The stamp has landed: pages laid out again later (the screen resized) take the status at once. */
  const [landed, setLanded] = useState(false);
  const board = `/case/${caseData.id}/files`;
  const number = fileNumber(index);

  const target: PinTarget | undefined = state.pins[evidence.id];
  /** Whether the file is pinned now, for the drag (set up once). */
  const pinnedRef = useRef(target !== undefined);
  useEffect(() => {
    pinnedRef.current = target !== undefined;
  }, [target]);
  const sources = evidence.sources
    .map((id) => caseData.sources.find((source) => source.id === id))
    .filter((source): source is Source => source !== undefined);
  const nextId = nextUnopenedId(caseData, state.opened, evidence.id);
  const related = useMemo(
    () => relatedFiles(caseData, evidence.id),
    [caseData, evidence.id],
  );

  // ---- The reader's sheets. The left page is fixed. The right page is a pile of sheets; `page` is the one on top.
  // The sheets are cut by what really fits (nothing scrolls): the room is measured on an invisible copy of a sheet, at
  // its real size, and again whenever it changes (a resize, the fonts arriving). Where nothing has a layout (a test),
  // the old character budget stands in.
  const probeRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<PageRoom>({ width: 0, height: 0 });
  const measured = room.width > 0 && room.height > 0;
  useLayoutEffect(() => {
    const probe = probeRef.current;
    if (probe === null) {
      return;
    }
    const read = () => {
      const width = Math.round(probe.clientWidth);
      // On a laptop the folder is as tall as its taller page, up to 86% of the screen (at most 56rem): a sheet may use
      // that, less the folder's padding and the Back / Next row. On a phone the pile has a fixed height.
      const height = isDesktop
        ? Math.round(Math.min(window.innerHeight * 0.86, 56 * 16) - 48 - 64)
        : Math.round(probe.clientHeight);
      setRoom((before) =>
        before.width === width && before.height === height
          ? before
          : { width, height },
      );
    };
    read();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(read);
    observer.observe(probe);
    void document.fonts?.ready.then(read);
    return () => observer.disconnect();
  }, [isDesktop]);
  const sheets = useMemo((): Page[] => {
    const blocks = [
      { heading: "What it is", paragraphs: evidence.detail },
      { heading: "Who said it, and when", paragraphs: evidence.whoSaid ?? [] },
      { heading: "How solid it is", paragraphs: evidence.howSolid ?? [] },
    ].filter((block) => block.paragraphs.length > 0);
    return measured
      ? measurePages(
          blocks,
          room,
          related.map((file) => ({
            number: fileNumber(
              caseData.evidence.findIndex((item) => item.id === file.id),
            ),
            title: file.title,
          })),
        )
      : paginate(blocks, isDesktop ? PAGE_BUDGET.desktop : PAGE_BUDGET.phone);
  }, [evidence, isDesktop, measured, room, related, caseData]);
  const [paging, setPaging] = useState({ key: sheets.length, page: 0 });
  // The sheets can be cut again (a resize): the pile starts from the top then.
  const page =
    paging.key === sheets.length ? Math.min(paging.page, sheets.length - 1) : 0;
  const setPage = useCallback(
    (to: number) => setPaging({ key: sheets.length, page: to }),
    [sheets.length],
  );
  const turningRef = useRef(false);
  /** After a turn: the sheet to put back to plain (it was lifted away), and which way it went. */
  const turnedRef = useRef<{
    direction: "next" | "back";
    left: HTMLElement | null;
  } | null>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const sheetAt = useCallback(
    (at: number) =>
      rootRef.current?.querySelector<HTMLElement>(
        `[data-reader-page="${at}"]`,
      ) ?? null,
    [],
  );

  /** Turns one sheet. Next: the top sheet lifts up and to the right and fades out, the next lies already beneath.
   * Back: the sheet slides down again on top. Only that sheet moves. Reduced motion: it only fades. */
  const turn = useCallback(
    (direction: "next" | "back") => {
      const to = page + (direction === "next" ? 1 : -1);
      if (to < 0 || to >= sheets.length || turningRef.current) {
        return;
      }
      emitStoryEvent({ type: "page-turn", direction });
      const leaving = sheetAt(page);
      if (
        direction === "back" ||
        leaving === null ||
        typeof window.matchMedia !== "function"
      ) {
        turnedRef.current = { direction, left: null };
        setPage(to);
        return;
      }
      turningRef.current = true;
      gsap.to(leaving, {
        ...(reducedMotion ? {} : { x: LIFT.x, y: LIFT.y }),
        opacity: 0,
        ...tween("paper.lift"),
        onComplete: () => {
          turningRef.current = false;
          turnedRef.current = { direction, left: leaving };
          setPage(to);
        },
      });
    },
    [page, sheets.length, sheetAt, reducedMotion, setPage],
  );
  const turnRef = useRef(turn);
  useEffect(() => {
    turnRef.current = turn;
  });
  // Going back, the sheet that returns slides down onto the pile; the one lifted away is put back to plain.
  useLayoutEffect(() => {
    const turned = turnedRef.current;
    turnedRef.current = null;
    if (turned === null) {
      return;
    }
    if (turned.left !== null) {
      gsap.set(turned.left, { clearProps: "transform" });
    }
    const arriving = sheetAt(page);
    if (
      turned.direction !== "back" ||
      arriving === null ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    turningRef.current = true;
    gsap.fromTo(
      arriving,
      reducedMotion ? { opacity: 0 } : { x: LIFT.x, y: LIFT.y, opacity: 0 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        ...tween("paper.lift"),
        clearProps: "transform,opacity",
        onComplete: () => void (turningRef.current = false),
      },
    );
  }, [page, reducedMotion, sheetAt]);

  // The reader is a modal: the click as it opens, and as it closes.
  useEffect(() => {
    emitStoryEvent({ type: "reader", open: true });
    return () => emitStoryEvent({ type: "reader", open: false });
  }, []);

  /** Closing, the opening in reverse: the cover turns shut while the folder shifts back, then it travels home. */
  const close = useCallback(() => {
    if (closingRef.current) {
      return;
    }
    const folder = folderRef.current;
    const cover = coverRef.current;
    const shift = shiftRef.current;
    const flies =
      typeof window.matchMedia === "function" &&
      window.matchMedia(DESKTOP_QUERY).matches &&
      !window.matchMedia(MOTION_QUERIES.reduced).matches;
    if (
      folder === null ||
      cover === null ||
      shift === null ||
      !flies ||
      folder.getBoundingClientRect().width === 0
    ) {
      recordFlight(evidence.id, "out", null);
      navigate(board);
      return;
    }
    closingRef.current = true;
    const timeline = gsap.timeline({
      onComplete: () => {
        // The desk flies the closed folder from here to its place on the floor.
        recordFlight(evidence.id, "out", folder);
        navigate(board);
      },
    });
    timeline.to(cover, { rotateY: 0, ...tween("paper.move") }, 0);
    timeline.to(
      shift,
      { x: -folder.offsetWidth / 2, ...tween("paper.move") },
      0,
    );
    timeline.to(
      '[data-file="backdrop"]',
      { opacity: 0.35, ...tween("paper.move") },
      0,
    );
  }, [board, evidence.id, navigate]);

  // Escape closes the file. A portal open inside it takes Escape first (it stops the key at the document).
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        close();
        return;
      }
      // The arrow keys turn the sheets, unless a menu has them.
      const inMenu =
        (event.target as Element | null)?.closest?.(
          '[role="menu"], input, textarea',
        ) != null;
      const next = ["ArrowRight", "PageDown"].includes(event.key);
      const back = ["ArrowLeft", "PageUp"].includes(event.key);
      if (!inMenu && !event.defaultPrevented && (next || back)) {
        event.preventDefault();
        turnRef.current(next ? "next" : "back");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close]);

  // The first visit's hints: a file is open, so the Pin menu's hint is next.
  const hints = useDeskHints();
  const reachPinMenu = hints?.reachPinMenu;
  useEffect(() => reachPinMenu?.(), [reachPinMenu]);
  // A file is a new screen: the focus starts on its title.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useGSAP(
    () => {
      /** The file counts as opened as it opens. */
      const markOpened = () => {
        if (markedRef.current) {
          return;
        }
        markedRef.current = true;
        dispatch({ type: "OPEN_EVIDENCE", evidenceId: evidence.id });
        emitStoryEvent({ type: "folder-open", evidence: evidence.id });
      };
      markOpened();
      if (typeof window.matchMedia !== "function") {
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION_QUERIES, (context) => {
        const reduced = context.conditions?.reduced === true;
        const folder = folderRef.current;
        const timeline = gsap.timeline({
          defaults: { ease: MOTION["paper.lift"].ease },
        });
        timeline.fromTo(
          '[data-file="backdrop"]',
          { opacity: 0 },
          { opacity: 1, duration: TIMING.backdrop },
          0,
        );
        // The closed folder (one page wide) rises from its spot on the floor and travels to the centre, growing to
        // full size; then its cover turns open on its left edge, in real 3D, while the folder shifts right by half
        // a page so the open spread ends centred. Reduced motion (or a phone): a crossfade.
        const cover = coverRef.current;
        const shift = shiftRef.current;
        let lead = 0;
        if (
          !reduced &&
          cover !== null &&
          folder !== null &&
          shift !== null &&
          window.matchMedia(DESKTOP_QUERY).matches
        ) {
          const half = folder.offsetWidth / 2;
          const swing = tween("paper.move").duration;
          const flight = flightFor(evidence.id, "in");
          gsap.set(cover, { rotateY: 0 });
          gsap.set(shift, { x: -half });
          let travel: number;
          if (flight?.state != null) {
            gsap.set(folder, { clearProps: "transform" });
            timeline.add(
              Flip.from(flight.state, {
                targets: folder,
                scale: true,
                ...tween("paper.move"),
                onComplete: () =>
                  void gsap.set(folder, { clearProps: "transform" }),
              }),
              0,
            );
            travel = tween("paper.move").duration;
          } else {
            timeline.fromTo(
              folder,
              { opacity: 0, scale: 0.95 },
              { opacity: 1, scale: 1, ...tween("paper.lift") },
              0,
            );
            travel = tween("paper.lift").duration;
          }
          timeline.to(
            cover,
            { rotateY: COVER_OPEN, ...tween("paper.move") },
            travel,
          );
          timeline.to(shift, { x: 0, ...tween("paper.move") }, travel);
          lead = travel + swing;
        } else {
          // The page's counter-turn (rotateY 180) exists only on a laptop, so only a laptop's cover may stay turned.
          // On a phone the cover never turns: the page stays on its front face, reading normally.
          if (cover !== null) {
            if (window.matchMedia(DESKTOP_QUERY).matches) {
              gsap.set(cover, { rotateY: COVER_OPEN });
            } else {
              gsap.set(cover, { clearProps: "transform" });
            }
          }
          timeline.fromTo(
            folder,
            { opacity: 0 },
            { opacity: 1, ...tween("page.fade") },
            0,
          );
        }

        // Plain paper first; after a beat the stamp presses in (motion.md).
        const stampAt = (lead > 0 ? lead : TIMING.enter) + TIMING.stampBeat;
        const landed = stampAt + MOTION["stamp.hit"].duration + STEP.fast;
        timeline.add(stampHit('[data-file="stamp"]', { reduced }), stampAt);
        // As it lands, the paper becomes its status. The end states live in effects.css, keyed on data-revealed;
        // written to the element, never to React state.
        timeline.call(
          () => {
            rootRef.current
              ?.querySelectorAll('[data-file="sheet"], [data-reader-page]')
              .forEach((sheet) => sheet.setAttribute("data-revealed", "true"));
            setLanded(true);
            emitStoryEvent({
              type: "stamp",
              evidence: evidence.id,
              status: evidence.status,
            });
            emitStoryEvent({
              type: `stamp:${evidence.status}`,
              evidence: evidence.id,
            });
          },
          undefined,
          landed,
        );
        const stamp =
          rootRef.current?.querySelector<HTMLElement>('[data-file="stamp"]') ??
          null;
        if (evidence.status === "record" && !reduced) {
          // It lands heavy: the folder gives a tiny shake, and the ink spreads a little as it settles.
          timeline.to(
            folder,
            {
              keyframes: {
                x: [
                  0,
                  -STAMP_MOMENT.shake,
                  STAMP_MOMENT.shake,
                  -STAMP_MOMENT.shake / 2,
                  0,
                ],
              },
              ...tween("stamp.shake"),
            },
            stampAt + MOTION["stamp.hit"].duration,
          );
          if (stamp !== null) {
            timeline.fromTo(
              stamp,
              { scale: 1 },
              { scale: STAMP_MOMENT.spread, ...tween("stamp.spread") },
              landed,
            );
          }
        }
        if (evidence.status === "disputed" && !reduced && stamp !== null) {
          // It lands a little crooked.
          timeline.fromTo(
            stamp,
            { rotation: 0 },
            { rotation: STAMP_MOMENT.crooked, ...tween("paper.land") },
            landed - STEP.fast,
          );
        }
        if (evidence.status === "record") {
          // The seal presses in beside the stamp.
          timeline.fromTo(
            '[data-file="seal"]',
            reduced ? { opacity: 0 } : { opacity: 0, scale: 1.1 },
            { opacity: 1, scale: 1, duration: TIMING.seal },
            landed,
          );
        }
      });
    },
    { scope: rootRef },
  );

  /** A click outside the folder (on the dimmed desk) closes the file, like Escape. */
  const closeOnOutsideClick = (event: MouseEvent<HTMLDivElement>) => {
    // A portal card opened inside the file is not "outside" it (its clicks bubble through React).
    if (
      (event.target as Element).closest(
        '[data-file="folder"], [data-portal="root"], [data-file="pin-menu-list"]',
      ) === null
    ) {
      close();
    }
  };
  /**
   * "Back to the floor": the file comes off the board (or the tray) and goes back to the floor, still opened, to its
   * own spot (not to where it was last dropped).
   */
  const desk = useDeskOutlet();
  /**
   * The folder let go over the floor (or anywhere that is not a theory or the tray): it lies there, taken off its
   * theory if it was pinned, and the file closes; the desk flies the folder from the hand to its new spot.
   */
  const putOnFloor = (point: { x: number; y: number }, unpinIt: boolean) => {
    recordFlight(evidence.id, "out", folderRef.current);
    if (desk !== null) {
      desk.dropOnFloor(evidence.id, point, unpinIt);
    } else if (unpinIt) {
      dispatch({ type: "UNPIN_EVIDENCE", evidenceId: evidence.id });
    }
    navigate(board);
  };
  const putOnFloorRef = useRef(putOnFloor);
  useEffect(() => {
    putOnFloorRef.current = putOnFloor;
  });
  const unpin = () => {
    desk?.forgetFloorSpot(evidence.id);
    dispatch({ type: "UNPIN_EVIDENCE", evidenceId: evidence.id });
  };
  /** Tab stays inside the open file. */
  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    const root = event.currentTarget;
    if (event.key !== "Tab" || !root.contains(document.activeElement)) {
      return;
    }
    // Sorted into document order by hand: not every DOM returns a selector list's matches that way.
    const stops = [...root.querySelectorAll<HTMLElement>(TAB_STOPS)]
      .filter((stop) => !stop.closest("[hidden]"))
      .sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1,
      );
    if (stops.length === 0) {
      return;
    }
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === headingRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  /** The pin itself: the desk takes over from here, flying the folder to its place. */
  const finishPin = useCallback(
    (choice: PinTarget) => {
      recordFlight(evidence.id, "out", folderRef.current);
      dispatch({
        type: "PIN_EVIDENCE",
        evidenceId: evidence.id,
        target: choice,
      });
      emitStoryEvent({ type: "pin", evidence: evidence.id, target: choice });
      const pinned: PinnedState = { pinned: evidence.id };
      navigate(board, { state: pinned });
    },
    [board, dispatch, evidence.id, navigate],
  );

  // Desktop, fine pointer, full motion: the folder can be grabbed by its manila edge (or the inside of its cover)
  // and dragged onto a theory note or the tray. It closes in the hand as it lifts, and shrinks to a held size;
  // the desk shows through. Let go anywhere else (the floor, the board's empty space, past the edges), it goes back
  // to the floor where it was let go, kept inside it (review-fixes brief, 4). Never required: the Pin menu does the
  // same (its "Back to the floor" for a pinned file).
  useGSAP(
    () => {
      const root = rootRef.current;
      const folder = folderRef.current;
      if (root === null || folder === null || !canDrag()) {
        return;
      }
      const backdrop = root.querySelector('[data-file="backdrop"]');
      const cover = coverRef.current;
      const triggers = [folder];
      let targets: Element[] = [];
      let hot: Element | null = null;

      // The folder's edge is a handle: the hand over it, grabbing while carried.
      triggers.forEach(
        (trigger) => ((trigger as HTMLElement).dataset.draggable = "true"),
      );
      const [draggable] = Draggable.create(folder, {
        type: "x,y",
        cursor: "grab",
        activeCursor: "grabbing",
        trigger: triggers,
        minimumMovement: 6,
        zIndexBoost: false,
        // The paper and everything on it stay readable, selectable and usable: only the manila is a handle.
        clickableTest: (element: Element) =>
          element instanceof Element && element.closest(NOT_A_HANDLE) !== null,
        onPress(event: PointerEvent) {
          // The folder shrinks around the point where it was grabbed, so that point stays under the pointer.
          const box = folder.getBoundingClientRect();
          gsap.set(folder, {
            transformOrigin: `${event.clientX - box.left}px ${event.clientY - box.top}px`,
          });
        },
        onDragStart() {
          targets = dropTargets();
          root.dataset.dragging = "true";
          emitStoryEvent({
            type: "flip",
            evidence: evidence.id,
            direction: "close",
          });
          // The cover shuts first, and the folder shrinks to its closed size under the cursor.
          if (cover !== null) {
            gsap.fromTo(
              cover,
              { rotateY: COVER_OPEN },
              { rotateY: 0, ...tween("folder.swing"), overwrite: true },
            );
          }
          const open = folder.getBoundingClientRect();
          gsap.to(folder, {
            scaleX:
              open.width > 0
                ? CLOSED.width /
                  (open.width /
                    (Number(gsap.getProperty(folder, "scaleX")) || 1))
                : 0.2,
            scaleY:
              open.height > 0
                ? CLOSED.height /
                  (open.height /
                    (Number(gsap.getProperty(folder, "scaleY")) || 1))
                : 0.2,
            ...tween("paper.lift"),
            overwrite: "auto",
          });
          gsap.to(backdrop, {
            opacity: 0.2,
            ...tween("hover"),
            overwrite: true,
          });
        },
        onDrag() {
          hot = markHotTarget(draggable, targets);
        },
        onDragEnd() {
          clearHotTargets(targets);
          // Where it was let go: the folder's centre on the screen.
          const box = folder.getBoundingClientRect();
          const at = {
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
          };
          const outcome = dropOutcome(
            { from: "open-file", pinned: pinnedRef.current },
            dropTargetFor(hot, caseData.theories, at),
            at,
          );
          hot = null;
          if (outcome.kind === "pin") {
            finishPin(outcome.target);
            return;
          }
          if (outcome.kind === "settle" || outcome.kind === "unpin") {
            putOnFloorRef.current(at, outcome.kind === "unpin");
            return;
          }
          // (No other outcome for the open file; should one come, it opens again where it was.)
          delete root.dataset.dragging;
          emitStoryEvent({
            type: "flip",
            evidence: evidence.id,
            direction: "open",
          });
          if (cover !== null) {
            gsap.to(cover, {
              rotateY: COVER_OPEN,
              ...tween("folder.swing"),
              overwrite: true,
            });
          }
          gsap.to(folder, {
            x: 0,
            y: 0,
            scaleX: 1,
            scaleY: 1,
            ...tween("paper.lift"),
            overwrite: "auto",
          });
          gsap.to(backdrop, { opacity: 1, ...tween("hover"), overwrite: true });
        },
      });
      return () => {
        clearHotTargets(targets);
        draggable.kill();
        triggers.forEach(
          (trigger) => delete (trigger as HTMLElement).dataset.draggable,
        );
      };
    },
    { scope: rootRef },
  );

  /** Pins the file: the desk takes over from here, flying the folder to its place. */
  const pin = (choice: PinTarget) => {
    if (pinningRef.current) {
      return;
    }
    pinningRef.current = true;
    finishPin(choice);
  };

  /** The pin question, on the left page, under the stamp. */
  const pinSection = (
    <section
      aria-labelledby="pin-question"
      className="mt-6 border-t border-ink/20 pt-5"
    >
      <h3 id="pin-question" className="font-voice text-[1.0625rem] text-ink">
        Which theory does this point to?
      </h3>
      <PinHint />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <PinMenu
          theories={caseData.theories}
          current={target}
          onPin={pin}
          onUnpin={isDesktop ? unpin : undefined}
        />
        {target !== undefined && (
          <p data-file="pinned-to" className="font-voice text-sm text-ink/80">
            Pinned to {pinTargetTitle(caseData, target)}
          </p>
        )}
      </div>
    </section>
  );
  const linksNav = (
    <nav
      aria-label="Case files"
      className="mt-auto flex pt-6 flex-wrap items-center justify-between gap-x-6 gap-y-1"
    >
      <Link
        to={board}
        data-ui-sound="off"
        onClick={(event) => {
          event.preventDefault();
          close();
        }}
        className={`${LINK_CLASSES} text-ink/80 underline hover:text-ink`}
      >
        Back to the board
      </Link>
      {nextId !== null && (
        <Link
          to={`${board}/${nextId}`}
          className={`${LINK_CLASSES} text-record underline hover:text-ink`}
        >
          Next file
        </Link>
      )}
    </nav>
  );
  const buttonClasses =
    "inline-flex min-h-11 items-center rounded-[2px] border border-ink/50 px-4 font-voice text-sm tracking-[0.1em] text-ink underline-offset-4 hover:underline hover:decoration-2 disabled:border-ink/25 disabled:text-ink/70 disabled:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass";

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-title"
      data-page="case"
      onKeyDown={trapFocus}
      data-lenis-prevent
      onClick={closeOnOutsideClick}
      // A laptop fits the screen. A phone reads like a page: the left page, then the pile of sheets, scrolling as one.
      className="fixed inset-0 z-40 overflow-y-auto overscroll-contain px-3 pt-[calc(var(--case-header)+1rem)] pb-10 sm:px-6 lg:grid lg:place-items-center lg:overflow-hidden lg:px-10 lg:pt-[var(--case-header)] lg:pb-6"
    >
      {/* The desk dims behind the open file. */}
      <div
        data-file="backdrop"
        aria-hidden="true"
        className="fixed inset-0 bg-night/90"
      />

      {/* The open folder: a closed folder is one page wide; its front cover turns open on its left edge (real 3D) onto
          the left half, and the left page is the cover's inside. Both pages together are 80% of the screen wide on a
          laptop (at most 75rem). The frame keeps a slight resting tilt. */}
      <div
        data-file="frame"
        className={`mx-auto max-w-3xl lg:grid lg:w-[min(80vw,75rem)] lg:max-w-none lg:grid-cols-2 ${RESTING_TILT}`}
      >
        <div
          ref={shiftRef}
          className="lg:col-start-2 lg:grid lg:max-h-[min(86svh,56rem)] lg:grid-rows-[minmax(0,1fr)]"
        >
          <div
            ref={folderRef}
            data-file="folder"
            data-flip-id={`file-${evidence.id}`}
            className="relative flex flex-col gap-4 lg:grid lg:max-h-[min(86svh,56rem)] lg:min-h-0 lg:grid-rows-[minmax(0,1fr)] lg:gap-0 lg:[perspective-origin:0%_50%] lg:[perspective:1800px]"
          >
            {/* The front cover: its outside shows only while the folder is closed; its inside is the left page. */}
            <div
              ref={coverRef}
              data-file="cover"
              className="relative z-10 lg:min-h-0 lg:origin-left lg:[grid-area:1/1] lg:[transform-style:preserve-3d]"
            >
              <div
                aria-hidden="true"
                className="reader-cover-front max-lg:!hidden"
              >
                <span className="rubber-stamp">UNEXAMINED</span>
                <p className="font-voice text-sm tracking-[0.18em] text-ink/80">
                  FILE {number}
                </p>
                <p className="font-legend text-4xl leading-tight text-ink">
                  {evidence.title}
                </p>
              </div>
              <div
                data-page-side="left"
                data-lenis-prevent
                className="reader-folder relative flex flex-col rounded-[3px] p-3 shadow-[0_8px_30px] shadow-black/60 sm:p-5 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-6 [backface-visibility:hidden] lg:[transform:rotateY(180deg)]"
              >
                <FileDocument
                  evidence={evidence}
                  number={number}
                  headingRef={headingRef}
                  revealed={shownStamped || landed}
                  sources={sources}
                  footer={linksNav}
                >
                  {pinSection}
                </FileDocument>
              </div>
            </div>

            {/* The right page: the content, a pile of sheets. Only the top sheet moves (Next, Back). */}
            <div
              data-page-side="right"
              className="reader-folder relative flex min-h-0 flex-col justify-start gap-3 rounded-[3px] p-3 shadow-[0_8px_30px] shadow-black/60 sm:p-5 lg:[grid-area:1/1] lg:p-6"
            >
              <div
                data-reader="pile"
                className="relative grid h-[min(30rem,62svh)] min-h-0 lg:h-auto lg:flex-1"
              >
                {sheets.map((content, at) => (
                  <ReaderPage
                    key={at}
                    id={evidence.id}
                    status={evidence.status}
                    page={content}
                    index={at}
                    count={sheets.length}
                    depth={at - page}
                    revealed={shownStamped || landed}
                    footer={
                      <RelatedFiles
                        related={related}
                        caseData={caseData}
                        board={board}
                      />
                    }
                  />
                ))}
                {/* An invisible copy of a sheet's size, to measure the room a sheet has. */}
                <div
                  ref={probeRef}
                  aria-hidden="true"
                  className="pointer-events-none invisible absolute inset-0"
                />
              </div>
              {sheets.length > 1 && (
                <div
                  data-reader="controls"
                  className="flex items-center justify-between gap-4 font-voice text-sm tracking-[0.1em] text-ink"
                >
                  <button
                    type="button"
                    data-reader="back"
                    data-ui-sound="off"
                    disabled={page === 0}
                    onClick={() => turn("back")}
                    className={buttonClasses}
                  >
                    ← Back
                  </button>
                  <p data-reader="where" aria-live="polite">
                    Page {page + 1} of {sheets.length}
                  </p>
                  <button
                    type="button"
                    data-reader="next"
                    data-ui-sound="off"
                    disabled={page >= sheets.length - 1}
                    onClick={() => turn("next")}
                    className={buttonClasses}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
