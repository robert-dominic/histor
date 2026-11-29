// src/lib/reader-pages.ts
// The file reader's pages: the right page's content (What it is, Who said it and when, How solid it is) cut into pages
// by length, so a long file continues on more pages. Pure. A laptop page holds more than a phone's.

export interface ReaderBlock {
  /** "What it is", "Who said it, and when", "How solid it is". */
  heading: string;
  paragraphs: string[];
}

export interface ReaderPage {
  blocks: ReaderBlock[];
}

/** How much one page holds, in characters (a heading counts as `headingCost`). */
export const PAGE_BUDGET = { desktop: 760, phone: 480, headingCost: 90 } as const;

/** Cuts a long paragraph at sentence ends so each piece fits `max` (a single long sentence stays whole). */
export function splitParagraph(text: string, max: number): string[] {
  if (text.length <= max) {
    return [text];
  }
  const sentences = text.split(/(?<=[.!?])\s+/);
  const out: string[] = [];
  let line = '';
  for (const sentence of sentences) {
    if (line !== '' && line.length + 1 + sentence.length > max) {
      out.push(line);
      line = sentence;
    } else {
      line = line === '' ? sentence : `${line} ${sentence}`;
    }
  }
  if (line !== '') {
    out.push(line);
  }
  return out;
}

/** The pages for the given blocks: at least one, in order, nothing lost. A block continues on the next page under its heading. */
export function paginate(blocks: ReaderBlock[], budget: number, headingCost: number = PAGE_BUDGET.headingCost): ReaderPage[] {
  const pages: ReaderPage[] = [];
  let current: ReaderBlock[] = [];
  let used = 0;
  const flush = () => {
    if (current.length > 0) {
      pages.push({ blocks: current });
    }
    current = [];
    used = 0;
  };
  for (const block of blocks) {
    let open: ReaderBlock | null = null;
    for (const paragraph of block.paragraphs.flatMap(text => splitParagraph(text, budget - headingCost))) {
      const cost = paragraph.length + (open === null ? headingCost : 0);
      if (used > 0 && used + cost > budget) {
        flush();
        open = null;
      }
      if (open === null) {
        open = { heading: block.heading, paragraphs: [] };
        current.push(open);
        used += headingCost;
      }
      open.paragraphs.push(paragraph);
      used += paragraph.length;
    }
  }
  flush();
  return pages.length > 0 ? pages : [{ blocks: [] }];
}
