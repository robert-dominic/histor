// src/lib/materials.ts
// The materials of the dread pass (dread pass, 1): everything recovered from the sea. Which torn edge a sheet has, and
// whether it carries a water ring or a curled corner, by a seeded pick from its id, so a file looks the same every
// visit and no two neighbours are alike. Pure.
import { hashUnit } from '@/lib/desk';

/** How many torn-edge masks there are (`.deckle-0` to `.deckle-3` in effects.css). */
export const DECKLES = 4;

/** The torn-edge mask class for `id`. */
export function deckleOf(id: string): string {
  return `deckle-${Math.floor(hashUnit(id, 'deckle') * DECKLES) % DECKLES}`;
}

/** The odd mark on a sheet: about one in three has a water ring (and where), about one in four a curled corner. */
export function paperMarks(id: string): { ring: { x: number; y: number } | null; curl: boolean } {
  const ring = hashUnit(id, 'ring') < 0.34 ? { x: 55 + hashUnit(id, 'ring-x') * 30, y: 8 + hashUnit(id, 'ring-y') * 60 } : null;
  return { ring, curl: hashUnit(id, 'curl') < 0.25 };
}

/** How a folder on the desk is dressed (run C, 4), fixed per file by a seeded pick from its id. */
export interface FolderMarks {
  /** A coffee stain on about two in five folders: where (percent from the top left) and how it is turned. */
  stain: { x: number; y: number; turn: number } | null;
  /** What holds it: a strip of tape across the top right corner, a pinned strip of paper, or nothing. */
  fixing: 'tape' | 'strip' | null;
  /** The fixing's tilt, in degrees. */
  tilt: number;
}

export function folderMarks(id: string): FolderMarks {
  const stain = hashUnit(id, 'f-stain') < 0.4 ? { x: 30 + hashUnit(id, 'f-stain-x') * 55, y: 30 + hashUnit(id, 'f-stain-y') * 55, turn: Math.floor(hashUnit(id, 'f-stain-r') * 360) } : null;
  const pick = hashUnit(id, 'f-fix');
  return { stain, fixing: pick < 0.35 ? 'tape' : pick < 0.6 ? 'strip' : null, tilt: 28 + Math.floor(hashUnit(id, 'f-tilt') * 24) };
}

/** A coffee stain on a page of the reader: about three pages in five, fixed per page by a seeded pick (run C, 4). */
export function pageStain(id: string): { x: number; y: number; turn: number } | null {
  return hashUnit(id, 'p-stain') < 0.6 ? { x: 15 + hashUnit(id, 'p-stain-x') * 70, y: 12 + hashUnit(id, 'p-stain-y') * 76, turn: Math.floor(hashUnit(id, 'p-stain-r') * 360) } : null;
}
