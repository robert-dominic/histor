// src/lib/eye-watch.ts
// When and where the ghost appears. Rarely: the first after 30 seconds of activity, then every 60 to 90 seconds on the
// story and 30 to 60 on the desk (doubled on a phone), for 3 to 5 seconds, then it fades. Activity is time with the
// page in view and the reader doing something (an input in the last 15 seconds), so it never opens on an idle screen.
// Where: a /case/ page's story or desk, peeking from a random edge of the screen (left, right, top or bottom, near a
// corner), over the floor, the board's edges or the story's picture alike; it only keeps away from an open file or any
// modal. The legends room has its own rule (`LEGENDS_EYE`): the first after about 45 seconds of activity there, then
// every 60 to 90 (doubled on a phone), peeking only from the left or right edge of the room and never over the book's
// pages. In development, ?face=now shows it at once. Pure parts, tested.

export const EYE = {
  /** Seconds of activity before the first face (the gaps after it are longer). */
  firstAfter: 30,
  /** Seconds of activity between two faces, on the story and on the desk (doubled on a phone). */
  betweenStory: [60, 90],
  betweenDesk: [30, 60],
  /** An input this recent (s) counts as activity. */
  activeWithin: 15,
  /** How long it stays, from the start of its fade-in to the start of its fade-out (s). */
  showFor: [3, 5],
  /** Its size: this tall (px), and this wide (the peek picture's own proportions, 2 by 3: GHOST_SHEET.peek). */
  height: 120,
  width: 80,
  /** How far from the screen's edge it sits (px), and how far it slides in from it. */
  margin: 8,
  slide: 28,
} as const;

export type EyeEdge = 'left' | 'right' | 'top' | 'bottom';
export interface EyePlacement {
  edge: EyeEdge;
  left: number;
  top: number;
}

/** A random edge, and a place near one of its two corners. `random` gives 0 to 1. */
export function eyePlacement(viewport: { width: number; height: number }, random: () => number = Math.random): EyePlacement {
  const edges: EyeEdge[] = ['left', 'right', 'top', 'bottom'];
  const edge = edges[Math.min(3, Math.floor(random() * 4))];
  // Near one end or the other of the edge: a corner.
  const along = random() < 0.5 ? random() * 0.25 : 0.75 + random() * 0.25;
  const { margin } = EYE;
  const free = (room: number, size: number) => margin + along * Math.max(0, room - size - margin * 2);
  switch (edge) {
    case 'left':
      return { edge, left: margin, top: free(viewport.height, EYE.height) };
    case 'right':
      return { edge, left: viewport.width - EYE.width - margin, top: free(viewport.height, EYE.height) };
    case 'top':
      return { edge, left: free(viewport.width, EYE.width), top: margin };
    default:
      return { edge, left: free(viewport.width, EYE.width), top: viewport.height - EYE.height - margin };
  }
}

/** Where the ghost slides in from: a little toward its edge. */
export function slideFrom(edge: EyeEdge): { x: number; y: number } {
  return { left: { x: -EYE.slide, y: 0 }, right: { x: EYE.slide, y: 0 }, top: { x: 0, y: -EYE.slide }, bottom: { x: 0, y: EYE.slide } }[edge];
}

/** Whether the ghost may appear now: enough activity (at least `first` seconds), and enough since the last. */
export function eyeDue(activeSeconds: number, nextAt: number, first: number = EYE.firstAfter): boolean {
  return activeSeconds >= Math.max(first, nextAt);
}

/** The next time (in seconds of activity) a face may appear, after one at `now`. */
export function nextEyeAt(now: number, random: () => number = Math.random, desk = false, phone = false): number {
  const [low, high] = desk ? EYE.betweenDesk : EYE.betweenStory;
  const scale = phone ? 2 : 1;
  return now + (low + random() * (high - low)) * scale;
}

/** A box on the screen, in px. */
export interface ScreenBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The legends room's ghost: rarer to begin with, and kept well clear of the book. */
export const LEGENDS_EYE = {
  /** Seconds of activity in the room before the first ghost; the gaps after it are the story's (60 to 90). */
  firstAfter: 45,
  /** Clear space kept between the ghost's box and the book's edge (px): room for its largest size and its tilt. */
  gutter: 20,
  /** Peeking from behind the screen's edge, at least this share of its width shows (one socket always does). */
  minVisible: 0.5,
} as const;

/**
 * Where the ghost peeks into the legends room: from its left or right edge (one picked at random, the other if it has
 * no room), beside the book, never over it. Where the space beside the book is narrower than the ghost, it peeks from
 * behind the screen's edge, half of it showing at least; where there is no such space, it may peek from that edge
 * above or below the book. Null when there is no room anywhere (a phone, where the pages fill the width).
 * `room` is the part of the screen the room fills (under the header).
 */
export function legendsPlacement(viewport: { width: number; height: number }, book: ScreenBox, room: ScreenBox, random: () => number = Math.random): EyePlacement | null {
  const { margin } = EYE;
  const { gutter } = LEGENDS_EYE;
  const first: EyeEdge = random() < 0.5 ? 'left' : 'right';
  const along = random();
  const between = (low: number, high: number) => low + along * Math.max(0, high - low);
  const tall = EYE.height + margin * 2;
  const beside = (edge: EyeEdge): EyePlacement | null => {
    const space = (edge === 'left' ? book.left : viewport.width - book.right) - gutter;
    if (space < EYE.width * LEGENDS_EYE.minVisible || room.bottom - room.top < tall) {
      return null;
    }
    const top = between(room.top + margin, room.bottom - EYE.height - margin);
    const whole = space >= EYE.width + margin;
    if (edge === 'left') {
      return { edge, left: whole ? margin : space - EYE.width, top };
    }
    return { edge, left: whole ? viewport.width - EYE.width - margin : viewport.width - space, top };
  };
  const band = (edge: EyeEdge): EyePlacement | null => {
    const bands = [
      { low: room.top, high: book.top - gutter },
      { low: book.bottom + gutter, high: room.bottom },
    ].filter(each => each.high - each.low >= tall);
    if (bands.length === 0) {
      return null;
    }
    const chosen = bands[Math.min(bands.length - 1, Math.floor(along * bands.length))];
    const top = between(chosen.low + margin, chosen.high - EYE.height - margin);
    return { edge, left: edge === 'left' ? margin : viewport.width - EYE.width - margin, top };
  };
  for (const edge of [first, first === 'left' ? 'right' : 'left'] as const) {
    const place = beside(edge) ?? band(edge);
    if (place !== null) {
      return place;
    }
  }
  return null;
}

/** Development only: `?face=now` in the address asks for the face straight away (never in a production build). */
export function faceForced(search: string, dev: boolean): boolean {
  return dev && new URLSearchParams(search).get('face') === 'now';
}

const CONTROL = 'a[href], button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [tabindex]:not([tabindex="-1"]), [data-portal-trigger]';

/** True when nothing readable or pressable lies under the box (at its centre and near its corners). */
export function boxIsClear(box: DOMRect, ignore: (element: Element) => boolean): boolean {
  if (typeof document.elementsFromPoint !== 'function') {
    return false;
  }
  const inset = 0.15;
  const points = [
    [0.5, 0.5],
    [inset, inset],
    [1 - inset, inset],
    [inset, 1 - inset],
    [1 - inset, 1 - inset],
  ];
  return points.every(([fx, fy]) =>
    document.elementsFromPoint(box.left + box.width * fx, box.top + box.height * fy).every(element => {
      if (ignore(element)) {
        return true;
      }
      if (element.closest(CONTROL) !== null) {
        return false;
      }
      // Text of its own (not only in children) is something to read.
      return ![...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '');
    })
  );
}
