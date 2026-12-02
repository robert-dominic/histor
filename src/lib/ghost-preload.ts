// src/lib/ghost-preload.ts
// The ghost's pictures, fetched before they are needed: the peek once a case page is open (or the 404 page), so a
// peek never fades in empty; the swarm's sheet and the face on the verdict page when the jump scare may follow (a
// legend relied on), so the face is there at the sting. Each picture is asked for once. Where there is no Image (Node),
// nothing is fetched.
import { GHOST_SHEET, SCARE_FACE } from '@/lib/ghost-images';

/** Kept, so a picture is fetched once and its request is not dropped. */
const fetched = new Map<string, HTMLImageElement>();

function fetchPicture(src: string): void {
  if (fetched.has(src) || typeof Image !== 'function') {
    return;
  }
  const picture = new Image();
  picture.decoding = 'async';
  picture.src = src;
  fetched.set(src, picture);
}

/** The peeking ghost's picture. */
export function preloadGhostPeek(): void {
  fetchPicture(GHOST_SHEET.peek.src);
}

/** The jump scare's pictures: the swarm's sheet, and the face unless it will not flash (reduced motion). */
export function preloadJumpScare({ flash }: { flash: boolean }): void {
  fetchPicture(GHOST_SHEET.full.src);
  if (flash) {
    fetchPicture(SCARE_FACE.flash.src);
  }
}

/** For tests: as if nothing had been fetched. */
export function forgetGhostPreloads(): void {
  fetched.clear();
}
