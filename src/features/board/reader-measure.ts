// src/features/board/reader-measure.ts
// Measures the reader's pages at their real size, so a page never has to scroll: the right page's text is laid out in a
// hidden copy of the page, at the page's real width, and cut where it would run past the page's height. The classes are
// the ones ReaderPage draws with, so the copy and the page break the same way.
import { splitInline } from "@/lib/inline-markup";
import {
  paginateFit,
  type ReaderBlock,
  type ReaderPage,
} from "@/lib/reader-pages";

export const READER_CLASSES = {
  article:
    "reader-page relative px-6 pt-7 pb-5 text-ink sm:px-8",
  stack: "flex flex-col gap-7",
  heading: "font-voice text-xs tracking-[0.18em] text-record uppercase",
  body: "mt-2 flex flex-col gap-3 font-record text-[1.0625rem] leading-[1.65] lg:text-[1.125rem]",
  related: "mt-6",
  relatedHeading: "font-voice text-xs tracking-[0.18em] text-ink/75 uppercase",
  relatedRow:
    "mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-0.5 font-record text-[1rem] leading-snug",
  relatedLink:
    "inline-flex min-h-9 items-center gap-2 rounded-[0.12em] text-record underline decoration-record/45 underline-offset-[0.2em] hover:decoration-record focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-record lg:min-h-0",
  relatedNumber: "font-voice text-[0.75rem] text-ink/75 tabular-nums",
  count:
    "mt-5 text-right font-voice text-[0.75rem] tracking-[0.14em] text-ink/75 tabular-nums",
} as const;

/** What a page has to lay out in: the content box of the page, in pixels. Both are 0 where nothing has a layout. */
export interface PageRoom {
  width: number;
  height: number;
}

const REF = /\{\{ref:[^|}]*\|([^}]*)\}\}/g;
/** The words as they read on the page: no {{ref}} or asterisk markup. */
export function plainText(text: string): string {
  return splitInline(text.replace(REF, "$1"))
    .map((part) => part.text)
    .join("");
}

/** One related file as the row shows it: its number and its title. */
export interface RelatedLabel {
  number: string;
  title: string;
}

/** Cuts the blocks into pages by what fits `room`; `related` is the row of related files the last page carries. */
export function measurePages(
  blocks: ReaderBlock[],
  room: PageRoom,
  related: RelatedLabel[],
): ReaderPage[] {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:${room.width}px`;
  const article = document.createElement("article");
  article.className = READER_CLASSES.article;
  host.append(article);
  document.body.append(host);
  const fits = (page: ReaderBlock[], withFooter: boolean): boolean => {
    article.replaceChildren();
    const stack = document.createElement("div");
    stack.className = READER_CLASSES.stack;
    for (const block of page) {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.className = READER_CLASSES.heading;
      heading.textContent = block.heading;
      const body = document.createElement("div");
      body.className = READER_CLASSES.body;
      for (const paragraph of block.paragraphs) {
        const line = document.createElement("p");
        line.textContent = plainText(paragraph);
        body.append(line);
      }
      section.append(heading, body);
      stack.append(section);
    }
    if (withFooter && related.length > 0) {
      const footer = document.createElement("div");
      footer.className = READER_CLASSES.related;
      const heading = document.createElement("h3");
      heading.className = READER_CLASSES.relatedHeading;
      heading.textContent = "Related files";
      const row = document.createElement("div");
      row.className = READER_CLASSES.relatedRow;
      for (const file of related) {
        const link = document.createElement("span");
        link.className = READER_CLASSES.relatedLink;
        const number = document.createElement("span");
        number.className = READER_CLASSES.relatedNumber;
        number.textContent = file.number;
        link.append(number, file.title);
        row.append(link);
      }
      footer.append(heading, row);
      article.append(stack, footer);
    } else {
      article.append(stack);
    }
    const count = document.createElement("p");
    count.className = READER_CLASSES.count;
    count.textContent = "1 / 1";
    article.append(count);
    return article.offsetHeight <= room.height;
  };
  try {
    return paginateFit(blocks, fits, related.length > 0);
  } finally {
    host.remove();
  }
}
