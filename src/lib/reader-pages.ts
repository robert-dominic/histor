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
export const PAGE_BUDGET = {
  desktop: 760,
  phone: 480,
  headingCost: 90,
} as const;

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

/**
 * Pages cut by what really fits (the reader never scrolls): `fits(blocks, withFooter)` says whether those blocks (and the
 * footer, the sources' card, when asked) fit one page at its real size. Greedy and in order, nothing lost. A paragraph that
 * does not fit a whole page alone is cut at sentence ends (and, failing that, at words) and goes on under its heading.
 * If the footer does not fit under the last page's text, it gets a page of its own (no blocks).
 */
export function paginateFit(blocks: ReaderBlock[], fits: (page: ReaderBlock[], withFooter: boolean) => boolean, withFooter: boolean): ReaderPage[] {
  const pages: ReaderPage[] = [];
  let current: ReaderBlock[] = [];
  const add = (page: ReaderBlock[], heading: string, text: string): ReaderBlock[] => {
    const last = page[page.length - 1];
    return last !== undefined && last.heading === heading
      ? [...page.slice(0, -1), { heading, paragraphs: [...last.paragraphs, text] }]
      : [...page, { heading, paragraphs: [text] }];
  };
  /** The longest start of `text` (cut at sentences, else words) that fits an empty page under `heading`; the rest follows. */
  const cut = (heading: string, text: string): [string, string] => {
    const pieces = text.split(/(?<=[.!?])\s+/);
    const units = pieces.length > 1 ? pieces : text.split(/\s+/);
    const glue = ' ';
    let taken = 1;
    for (let count = 1; count <= units.length; count += 1) {
      if (!fits(add([], heading, units.slice(0, count).join(glue)), false)) {
        break;
      }
      taken = count;
    }
    if (taken === 1 && pieces.length > 1) {
      // One sentence is already too long: cut it at words instead.
      const words = text.split(/\s+/);
      let count = 1;
      while (count < words.length && fits(add([], heading, words.slice(0, count + 1).join(' ')), false)) {
        count += 1;
      }
      return [words.slice(0, count).join(' '), words.slice(count).join(' ')];
    }
    return [units.slice(0, taken).join(glue), units.slice(taken).join(glue)];
  };
  for (const block of blocks) {
    for (const paragraph of block.paragraphs) {
      let rest = paragraph;
      while (rest !== '') {
        const tried = add(current, block.heading, rest);
        if (fits(tried, false)) {
          current = tried;
          rest = '';
        } else if (current.length > 0) {
          pages.push({ blocks: current });
          current = [];
        } else {
          const [head, tail] = cut(block.heading, rest);
          pages.push({ blocks: add([], block.heading, head) });
          rest = tail;
        }
      }
    }
  }
  if (current.length > 0) {
    pages.push({ blocks: current });
  }
  if (withFooter) {
    const last = pages[pages.length - 1];
    if (last === undefined || !fits(last.blocks, true)) {
      pages.push({ blocks: [] });
    }
  }
  return pages.length > 0 ? pages : [{ blocks: [] }];
}
