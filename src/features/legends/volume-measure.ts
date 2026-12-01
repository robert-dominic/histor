// src/features/legends/volume-measure.ts
// Cuts the legends volume into pages by what really fits, as the file reader does (board/reader-measure.ts): a page's
// content is laid out in an invisible copy at the page's real width and must not run past the page's height. Nothing
// on a page ever scrolls. The classes are the ones VolumePageView draws with, so the copy and the page break alike;
// a test holds the two to the same structure.

import { paginateVolume, type PageFits, type VolumePage } from '@/lib/legend-volume';
import { VOLUME_COPY } from '@/lib/ui-copy';
import type { CaseLegend } from '@/types/case';

/** What a page's text has to lay out in: the content box of a page, in pixels. 0 where nothing has a layout. */
export interface VolumeRoom {
  width: number;
  height: number;
}

/** The classes of a page's content, shared by the page and its measured copy. Literal, so Tailwind sees them. */
export function volumeClasses(phone: boolean) {
  return {
    content: 'volume-content flex flex-col',
    head: 'volume-head mb-[0.9em] text-center',
    masthead: 'volume-masthead font-legend leading-none text-volume-ink',
    told: 'mt-2 font-record text-[15px] leading-snug text-volume-ink/85 italic',
    headline: 'volume-headline mt-3 font-record leading-[1.05] text-balance text-volume-ink',
    text: phone ? 'volume-text font-record text-left text-[17px] leading-[1.6] text-volume-ghost' : 'volume-text font-record text-justify text-[18px] leading-[1.6] text-volume-ghost',
    record: 'volume-record mt-[1.1em] flex flex-col items-start gap-3',
    stamp: 'rubber-stamp volume-stamp text-[15px]',
    slip: 'volume-slip relative w-full px-4 pt-5 pb-4',
    slipText: phone ? 'font-voice text-[15px] leading-[1.55] text-volume-ink' : 'font-voice text-[16px] leading-[1.55] text-volume-ink',
    contentsHeading: 'volume-contents-heading mb-[0.6em] text-center font-legend leading-none text-volume-ink',
    contentsContinued: 'mb-[1em] text-center font-record text-[15px] leading-none text-volume-ink/85 italic',
    entries: 'flex flex-col gap-[0.6em]',
    entry: 'volume-entry block w-full rounded-[2px] text-left',
    entryRow: 'flex items-baseline gap-2',
    entryTitle: phone ? 'font-record text-[16px] leading-snug text-volume-ink' : 'font-record text-[17px] leading-snug text-volume-ink',
    leader: 'volume-leader min-w-6 flex-1',
    entryNumber: 'font-record text-[16px] text-volume-ink tabular-nums',
    entryTold: 'mt-0.5 block font-record text-[14px] leading-snug text-volume-ink/85 italic',
  } as const;
}

type Classes = ReturnType<typeof volumeClasses>;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.className = className;
  if (text !== undefined) {
    made.textContent = text;
  }
  return made;
}

/**
 * The content of one page as plain DOM, in VolumePageView's structure. Contents page numbers are drawn as "00": a
 * number's width barely moves a line, and the numbers are only known once the pages are cut.
 */
export function buildPageContent(page: VolumePage, legends: readonly CaseLegend[], classes: Classes): HTMLElement {
  const content = element('div', classes.content);
  if (page.kind === 'contents') {
    content.append(page.first ? element('h2', classes.contentsHeading, VOLUME_COPY.contents) : element('h2', classes.contentsContinued, VOLUME_COPY.contentsContinued));
    const list = element('ol', classes.entries);
    for (const index of page.entries) {
      const legend = legends[index];
      if (legend === undefined) {
        continue;
      }
      const item = element('li', '');
      const button = element('button', classes.entry);
      const row = element('span', classes.entryRow);
      row.append(element('span', classes.entryTitle, legend.title), element('span', classes.leader), element('span', classes.entryNumber, '00'));
      button.append(row, element('span', classes.entryTold, legend.asToldIn));
      item.append(button);
      list.append(item);
    }
    content.append(list);
    return content;
  }
  if (page.kind !== 'legend') {
    return content;
  }
  const legend = legends[page.legend];
  if (legend === undefined) {
    return content;
  }
  if (page.head) {
    const head = element('header', classes.head);
    head.append(element('p', classes.masthead, 'The Legend'), element('p', classes.told, legend.asToldIn), element('h2', classes.headline, legend.title));
    content.append(head);
  }
  if (page.fragments.length > 0) {
    const text = element('div', classes.text);
    for (const fragment of page.fragments) {
      const paragraph = element('p', '', fragment.text);
      if (fragment.start === 0) {
        paragraph.dataset.opens = 'true';
      }
      if (fragment.start === 0 && fragment.paragraph === 0) {
        paragraph.dataset.drop = 'true';
      }
      text.append(paragraph);
    }
    content.append(text);
  }
  if (page.record) {
    const record = element('section', classes.record);
    const slip = element('div', classes.slip);
    slip.append(element('p', classes.slipText, legend.record));
    record.append(element('span', classes.stamp, 'The record'), slip);
    content.append(record);
  }
  return content;
}

/** Roughly what a page holds where nothing has a layout (a test): characters, a head and a record costing more. */
export const VOLUME_BUDGET = { desktop: 1500, phone: 900, head: 320, record: 180, entry: 170, heading: 80, continued: 40 } as const;

export function estimateFits(legends: readonly CaseLegend[], phone: boolean): PageFits {
  const budget = phone ? VOLUME_BUDGET.phone : VOLUME_BUDGET.desktop;
  return page => {
    if (page.kind === 'title' || page.kind === 'end') {
      return true;
    }
    if (page.kind === 'contents') {
      return (page.first ? VOLUME_BUDGET.heading : VOLUME_BUDGET.continued) + page.entries.length * VOLUME_BUDGET.entry <= budget;
    }
    const record = legends[page.legend]?.record ?? '';
    const cost =
      (page.head ? VOLUME_BUDGET.head : 0) +
      page.fragments.reduce((sum, fragment) => sum + fragment.text.length, 0) +
      (page.record ? VOLUME_BUDGET.record + record.length : 0);
    return cost <= budget;
  };
}

/** Cuts the pages by what fits `room` at its real size. `pageWidth` sizes the headline, as on the page. */
export function measureVolume(legends: readonly CaseLegend[], room: VolumeRoom, phone: boolean, pageWidth: number): VolumePage[] {
  const classes = volumeClasses(phone);
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.dataset.volumeMeasure = 'true';
  host.className = 'volume-measure';
  host.style.cssText = `position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:${room.width}px`;
  host.style.setProperty('--page-w', `${pageWidth}px`);
  document.body.append(host);
  const fits: PageFits = page => {
    const content = buildPageContent(page, legends, classes);
    host.replaceChildren(content);
    return content.offsetHeight <= room.height;
  };
  try {
    return paginateVolume(legends, fits);
  } finally {
    host.remove();
  }
}
