// src/lib/chapter-card.ts
// The card that is pinned for about one screen of scroll between two chapters, while the next chapter's number and
// title are written with the pen ("Chapter II. The voyage."). The words and the timings live here.

const NUMERALS: [number, string][] = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

/** 1 to 39 in Roman numerals ("II", "IV", "XIV"). */
export function toRoman(value: number): string {
  let rest = Math.max(1, Math.min(39, Math.round(value)));
  let out = '';
  for (const [size, glyph] of NUMERALS) {
    while (rest >= size) {
      out += glyph;
      rest -= size;
    }
  }
  return out;
}

/** The two parts of a chapter's card: "Chapter II." and "The voyage." (`index` counts from 0). */
export function chapterCardText(index: number, heading: string): { number: string; title: string } {
  const title = heading.trim();
  return { number: `Chapter ${toRoman(index + 1)}.`, title: /[.!?…]$/.test(title) ? title : `${title}.` };
}

export const CHAPTER_CARD = {
  /** The card stays pinned for this many screens of scroll (only scroll distance: it never blocks or snaps). */
  pinScreens: 1,
  /** "Play the story" crosses the pinned card in about this long (seconds), so the pen has time and the reader a beat. */
  autoplaySeconds: 3.6,
  /** A letter of the card, in seconds. */
  letter: 0.07,
  /** The pause between the number and the title (seconds). */
  gap: 0.3,
} as const;
