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
    "reader-page relative z-[1] px-5 pt-8 pb-10 text-ink sm:px-10 sm:pt-10",
  stack: "flex flex-col gap-7",
  heading: "font-voice text-xs tracking-[0.18em] text-record uppercase",
  body: "mt-2 flex flex-col gap-3 font-record text-[1.0625rem] leading-[1.65] lg:text-[1.125rem]",
  count:
    "mt-8 text-right font-voice text-[0.75rem] tracking-[0.14em] text-ink/75 tabular-nums",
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

/** Cuts the blocks into pages by what fits `room`; `footerHeight` is the sources card's, when the last page carries one. */
export function measurePages(
  blocks: ReaderBlock[],
  room: PageRoom,
  footerHeight: number | null,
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
    if (withFooter && footerHeight !== null) {
      const footer = document.createElement("div");
      footer.style.height = `${footerHeight}px`;
      stack.append(footer);
    }
    const count = document.createElement("p");
    count.className = READER_CLASSES.count;
    count.textContent = "1 / 1";
    article.append(stack, count);
    return article.offsetHeight <= room.height;
  };
  try {
    return paginateFit(blocks, fits, footerHeight !== null);
  } finally {
    host.remove();
  }
}
