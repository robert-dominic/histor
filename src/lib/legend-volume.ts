// src/lib/legend-volume.ts
// The legends' bound volume, as data. Pure: no DOM, so the cutting rules can be tested on their own.
//
// The paper pages are cut by what really fits (`fits`, measured at the page's real size by volume-measure.ts): the title
// page, the contents (on as many pages as it needs), then each legend from a new page. A legend's text breaks at
// paragraph ends, then sentence ends, then between words, never inside a word. Its record follows its last paragraph,
// on the same page or, if there is no room, the next one.
//
// The book's items are what the page-turner holds: the leather cover, the paper pages, a blank endpaper where the count
// would leave the back board facing a page, and the back cover. Its spreads follow StPageFlip's own rule with a cover:
// the cover alone, then pairs, then the back cover alone (landscape), or one item at a time (portrait).

import type { CaseLegend } from '@/types/case';

/** A piece of one legend paragraph: `start` is where it begins in the paragraph, in characters. */
export interface LegendFragment {
  paragraph: number;
  start: number;
  text: string;
}

export type VolumePage =
  | { kind: 'title' }
  | { kind: 'contents'; entries: number[]; first: boolean }
  | {
      kind: 'legend';
      legend: number;
      /** The legend's first page: it carries the masthead, the source line and the headline. */
      head: boolean;
      fragments: LegendFragment[];
      /** The record's stamp and slip close this page. */
      record: boolean;
    };

/** Does this page's content fit one page? */
export type PageFits = (page: VolumePage) => boolean;

/** Where a sentence may end: after . ! ? or …, and any closing quote or bracket. */
const SENTENCE_BREAK = /(?<=[.!?…]["'”’)\]]*)\s+/g;
const WORD_BREAK = /\s+/g;

/** The places `text` may break: each is the whitespace between two pieces, as [start, end]. */
function breaks(text: string, pattern: RegExp): [number, number][] {
  return [...text.matchAll(pattern)].filter(match => match.index > 0 && match.index + match[0].length < text.length).map(match => [match.index, match.index + match[0].length]);
}

/**
 * The longest start of `text` that `fitsWith` accepts, broken at a sentence end if any sentence fits, else between
 * words. Returns the cut, or null if not even one word fits.
 */
function longestStart(text: string, fitsWith: (piece: string) => boolean): { head: string; restAt: number } | null {
  const pick = (cuts: [number, number][]): [number, number] | null => {
    // Fitting only grows harder as the piece grows, so the longest piece that fits is found by halving.
    let low = 0;
    let high = cuts.length - 1;
    let found: [number, number] | null = null;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (fitsWith(text.slice(0, cuts[middle][0]))) {
        found = cuts[middle];
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    return found;
  };
  const cut = pick(breaks(text, SENTENCE_BREAK)) ?? pick(breaks(text, WORD_BREAK));
  return cut === null ? null : { head: text.slice(0, cut[0]), restAt: cut[1] };
}

/** The first word of `text`, for a page so small that nothing fits: the reader still gets every word, in order. */
function firstWord(text: string): { head: string; restAt: number } {
  const match = /\s+/.exec(text);
  return match === null ? { head: text, restAt: text.length } : { head: text.slice(0, match.index), restAt: match.index + match[0].length };
}

/** Cuts the volume's paper pages. At least the title page and one contents page; every legend from a new page. */
export function paginateVolume(legends: readonly CaseLegend[], fits: PageFits): VolumePage[] {
  const pages: VolumePage[] = [{ kind: 'title' }];

  // The contents: whole entries, as many to a page as fit.
  let entries: number[] = [];
  legends.forEach((_, index) => {
    const tried = [...entries, index];
    if (entries.length === 0 || fits({ kind: 'contents', entries: tried, first: !pages.some(page => page.kind === 'contents') })) {
      entries = tried;
    } else {
      pages.push({ kind: 'contents', entries, first: !pages.some(page => page.kind === 'contents') });
      entries = [index];
    }
  });
  pages.push({ kind: 'contents', entries, first: !pages.some(page => page.kind === 'contents') });

  legends.forEach((legend, legendIndex) => {
    let page: Extract<VolumePage, { kind: 'legend' }> = { kind: 'legend', legend: legendIndex, head: true, fragments: [], record: false };
    const withFragment = (fragment: LegendFragment): typeof page => ({ ...page, fragments: [...page.fragments, fragment] });
    const turn = () => {
      pages.push(page);
      page = { kind: 'legend', legend: legendIndex, head: false, fragments: [], record: false };
    };

    legend.body.forEach((paragraph, paragraphIndex) => {
      let start = 0;
      while (start < paragraph.length) {
        const rest = paragraph.slice(start);
        const whole = withFragment({ paragraph: paragraphIndex, start, text: rest });
        if (fits(whole)) {
          page = whole;
          break;
        }
        const cut = longestStart(rest, piece => fits(withFragment({ paragraph: paragraphIndex, start, text: piece })));
        if (cut !== null) {
          page = withFragment({ paragraph: paragraphIndex, start, text: cut.head });
          start += cut.restAt;
          turn();
        } else if (page.fragments.length > 0 || page.head) {
          // Nothing more fits here: the paragraph goes on overleaf.
          turn();
        } else {
          // An empty page that cannot hold one word: take the word anyway, so the text always moves on.
          const word = firstWord(rest);
          page = withFragment({ paragraph: paragraphIndex, start, text: word.head });
          start += word.restAt;
          turn();
        }
      }
    });

    const closed = { ...page, record: true };
    if (fits(closed) || (page.fragments.length === 0 && !page.head)) {
      page = closed;
    } else {
      turn();
      page = { ...page, record: true };
    }
    pages.push(page);
  });

  return pages;
}

// ---- The book: items and spreads

export type VolumeItem =
  | { kind: 'cover' }
  | { kind: 'back' }
  | { kind: 'blank' }
  | { kind: 'paper'; page: VolumePage; /** The printed page number, from 1. */ number: number };

/**
 * The items the book holds. With `covers`, the leather cover comes first and the back cover last. In a two-page
 * spread (`landscape`) the paper count is made even with a blank endpaper, so the back cover lies alone and the title
 * page faces the contents.
 */
export function volumeItems(pages: readonly VolumePage[], { covers, landscape }: { covers: boolean; landscape: boolean }): VolumeItem[] {
  const paper: VolumeItem[] = pages.map((page, index) => ({ kind: 'paper', page, number: index + 1 }));
  if (landscape && paper.length % 2 === 1) {
    paper.push({ kind: 'blank' });
  }
  return covers ? [{ kind: 'cover' }, ...paper, { kind: 'back' }] : paper;
}

/** The spreads, as item indices: StPageFlip's rule with a cover, or plain pairs without one. */
export function volumeSpreads(count: number, { covers, landscape }: { covers: boolean; landscape: boolean }): number[][] {
  if (!landscape) {
    return Array.from({ length: count }, (_, index) => [index]);
  }
  const spreads: number[][] = [];
  let start = 0;
  if (covers && count > 0) {
    spreads.push([0]);
    start = 1;
  }
  for (let index = start; index < count; index += 2) {
    spreads.push(index < count - 1 ? [index, index + 1] : [index]);
  }
  return spreads;
}

/** The spread that shows item `index`, or the first. */
export function spreadOf(spreads: readonly number[][], index: number): number {
  const found = spreads.findIndex(spread => spread.includes(index));
  return found === -1 ? 0 : found;
}

/** The item index of a paper page (0-based page index), or of a legend's first page. */
export function itemOfPage(items: readonly VolumeItem[], pageIndex: number): number {
  const found = items.findIndex(item => item.kind === 'paper' && item.number === pageIndex + 1);
  return found === -1 ? 0 : found;
}

export function legendStartPage(pages: readonly VolumePage[], legend: number): number {
  const found = pages.findIndex(page => page.kind === 'legend' && page.legend === legend && page.head);
  return found === -1 ? 0 : found;
}

export function contentsPage(pages: readonly VolumePage[]): number {
  const found = pages.findIndex(page => page.kind === 'contents');
  return found === -1 ? 0 : found;
}

/** "Page 5 of 24", "Pages 4–5 of 24", or "The cover" where no paper page shows. */
export function pageLabel(items: readonly VolumeItem[], spread: readonly number[], total: number): string {
  const numbers = spread.flatMap(index => {
    const item = items[index];
    return item?.kind === 'paper' ? [item.number] : [];
  });
  if (numbers.length === 0) {
    return items[spread[0]]?.kind === 'back' ? 'The back cover' : 'The cover';
  }
  return numbers.length === 1 ? `Page ${numbers[0]} of ${total}` : `Pages ${numbers[0]}–${numbers[numbers.length - 1]} of ${total}`;
}

// ---- Keeping the reader's place when the pages are cut again (a resize, the fonts arriving)

export type VolumeAnchor = { kind: 'cover' } | { kind: 'back' } | { kind: 'page'; page: number } | { kind: 'legend'; legend: number; paragraph: number; offset: number };

/** What the reader is looking at: the first paper page of the spread, as a place in the text. */
export function anchorOf(items: readonly VolumeItem[], spread: readonly number[]): VolumeAnchor {
  const paper = spread.map(index => items[index]).find(item => item?.kind === 'paper');
  if (paper === undefined || paper.kind !== 'paper') {
    return items[spread[0]]?.kind === 'back' ? { kind: 'back' } : { kind: 'cover' };
  }
  const page = paper.page;
  if (page.kind !== 'legend') {
    return { kind: 'page', page: paper.number - 1 };
  }
  const first = page.fragments[0];
  return first === undefined
    ? { kind: 'legend', legend: page.legend, paragraph: page.head ? 0 : Number.MAX_SAFE_INTEGER, offset: 0 }
    : { kind: 'legend', legend: page.legend, paragraph: page.head ? 0 : first.paragraph, offset: page.head ? 0 : first.start };
}

/** The paper page index that holds `anchor` in a new cut of the pages; -1 for the covers. */
export function pageOfAnchor(pages: readonly VolumePage[], anchor: VolumeAnchor): number {
  if (anchor.kind === 'cover' || anchor.kind === 'back') {
    return -1;
  }
  if (anchor.kind === 'page') {
    const old = pages[anchor.page];
    return old !== undefined && old.kind !== 'legend' ? anchor.page : contentsPage(pages);
  }
  let found = legendStartPage(pages, anchor.legend);
  pages.forEach((page, index) => {
    if (page.kind !== 'legend' || page.legend !== anchor.legend) {
      return;
    }
    const first = page.fragments[0];
    const at = first === undefined ? Number.MAX_SAFE_INTEGER : first.paragraph;
    if (at < anchor.paragraph || (at === anchor.paragraph && (first?.start ?? 0) <= anchor.offset)) {
      found = Math.max(found, index);
    }
  });
  return found;
}

// ---- The volume's size on screen

export const VOLUME_FRAME = {
  /** The share of the screen the book may take: 92% of the width (at most 1200px) and 84% of the height. */
  widthShare: 0.92,
  maxWidth: 1200,
  heightShare: 0.84,
  /** A page is about 0.7 as wide as it is tall. */
  pageRatio: 0.7,
  /** The leather board showing around the pages, in px. */
  edge: { desktop: 9, phone: 5 },
  /** The control bar under the book and the gap above it, in px. */
  controls: 52,
  /** The case header: 2.75rem from 1024px, 2rem below (index.css `--case-header`). */
  header: { wide: 44, narrow: 32 },
  /** The margin around the book on a phone, in px. */
  phoneMargin: 10,
  /** Below this width the book shows one page at a time. */
  phoneBelow: 768,
} as const;

export interface VolumeSize {
  phone: boolean;
  pageWidth: number;
  pageHeight: number;
  edge: number;
}

/** The page size for a screen `width` by `height`: always fully on screen, under the header and over the controls. */
export function volumeSize(width: number, height: number): VolumeSize {
  const phone = width < VOLUME_FRAME.phoneBelow;
  const header = width >= 1024 ? VOLUME_FRAME.header.wide : VOLUME_FRAME.header.narrow;
  if (phone) {
    const edge = VOLUME_FRAME.edge.phone;
    const pageWidth = Math.max(160, Math.floor(width - 2 * (VOLUME_FRAME.phoneMargin + edge)));
    const pageHeight = Math.max(240, Math.floor(height - header - VOLUME_FRAME.controls - 2 * (VOLUME_FRAME.phoneMargin + edge)));
    return { phone, pageWidth, pageHeight, edge };
  }
  const edge = VOLUME_FRAME.edge.desktop;
  const roomWidth = Math.min(width * VOLUME_FRAME.widthShare, VOLUME_FRAME.maxWidth) - 2 * edge;
  const roomHeight = Math.min(height * VOLUME_FRAME.heightShare, height - header - VOLUME_FRAME.controls - 16) - 2 * edge;
  const pageHeight = Math.max(280, Math.floor(Math.min(roomHeight, roomWidth / (2 * VOLUME_FRAME.pageRatio))));
  const pageWidth = Math.floor(pageHeight * VOLUME_FRAME.pageRatio);
  return { phone, pageWidth, pageHeight, edge };
}

/** "The Legends of the Mary Celeste": a leading "The" in the case title goes lower case after "of". */
export function volumeTitle(caseTitle: string): string {
  return `The Legends of ${caseTitle.replace(/^The\s/, 'the ')}`;
}
