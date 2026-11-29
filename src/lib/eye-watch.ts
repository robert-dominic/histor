// src/lib/eye-watch.ts
// When and where the face appears. Often: about every 12 to 20 seconds of activity (the first after 8), for 3 to 5
// seconds, then it fades. Activity is time with the page in view and the player doing something (an input in the last
// 15 seconds), so it never opens on an idle screen. Where: any /case/ page, peeking from a random edge of the screen
// (left, right, top or bottom, near a corner), over the floor, the board's edges or the story's picture alike; it only
// keeps away from an open file or any modal. In development, ?face=now shows it at once. Pure parts, tested.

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
  /** Its size: this tall (px), and this wide (the picture's own proportions, 61 by 100). */
  height: 120,
  width: 73,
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

/** Where the face slides in from: a little toward its edge. */
export function slideFrom(edge: EyeEdge): { x: number; y: number } {
  return { left: { x: -EYE.slide, y: 0 }, right: { x: EYE.slide, y: 0 }, top: { x: 0, y: -EYE.slide }, bottom: { x: 0, y: EYE.slide } }[edge];
}

/** Whether a face may appear now: enough activity, and enough since the last. */
export function eyeDue(activeSeconds: number, nextAt: number): boolean {
  return activeSeconds >= Math.max(EYE.firstAfter, nextAt);
}

/** The next time (in seconds of activity) a face may appear, after one at `now`. */
export function nextEyeAt(now: number, random: () => number = Math.random, desk = false, phone = false): number {
  const [low, high] = desk ? EYE.betweenDesk : EYE.betweenStory;
  const scale = phone ? 2 : 1;
  return now + (low + random() * (high - low)) * scale;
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
