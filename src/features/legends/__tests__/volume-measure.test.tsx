// @vitest-environment jsdom
// src/features/legends/__tests__/volume-measure.test.tsx
// With a layout (here faked: a page's content is a pixel tall per two characters), the volume is cut so that no page
// runs past its room; and the measured copy has the very structure the page draws, so they break alike.
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { PageContent } from '@/features/legends/VolumePageView';
import { buildPageContent, measureVolume, volumeClasses } from '@/features/legends/volume-measure';
import type { VolumePage } from '@/lib/legend-volume';

const legends = maryCeleste.legends ?? [];
const ROOM = { width: 420, height: 420 };
const heightOf = (element: HTMLElement) => Math.ceil((element.textContent ?? '').length / 2) + (element.querySelector('header') === null ? 0 : 90);

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('volume-content') ? heightOf(this) : 0;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** An element tree as tag, classes and its own text, without decoration (aria-hidden) and with numbers as #. */
function shape(element: Element): string {
  const own = [...element.childNodes]
    .filter(node => node.nodeType === Node.TEXT_NODE)
    .map(node => node.textContent ?? '')
    .join('')
    .replace(/\d+/g, '#');
  const children = [...element.children].filter(child => child.getAttribute('aria-hidden') !== 'true').map(shape);
  return `<${element.tagName.toLowerCase()} class="${element.getAttribute('class') ?? ''}">${own}${children.join('')}</${element.tagName.toLowerCase()}>`;
}

describe('measuring the volume', () => {
  test('no page runs past its room, and nothing is left in the measuring copy', () => {
    for (const phone of [false, true]) {
      const pages = measureVolume(legends, ROOM, phone, 500);
      expect(pages.length).toBeGreaterThan(legends.length + 2);
      for (const page of pages) {
        const content = buildPageContent(page, legends, volumeClasses(phone));
        document.body.append(content);
        expect(heightOf(content)).toBeLessThanOrEqual(ROOM.height);
        content.remove();
      }
      expect(document.querySelector('[data-volume-measure]')).toBeNull();
    }
  });

  test('the measured copy has the structure of the drawn page', () => {
    const pages: VolumePage[] = [
      { kind: 'contents', entries: [0, 1, 2], first: true },
      { kind: 'contents', entries: [3], first: false },
      { kind: 'legend', legend: 0, head: true, fragments: [{ paragraph: 0, start: 0, text: legends[0].body[0] }], record: false },
      { kind: 'legend', legend: 0, head: false, fragments: [{ paragraph: 1, start: 4, text: legends[0].body[1].slice(4) }, { paragraph: 2, start: 0, text: legends[0].body[2] }], record: true },
    ];
    for (const phone of [false, true]) {
      for (const page of pages) {
        const { container } = render(
          <PageContent
            page={page}
            title="The Legends of the Mary Celeste"
            legends={legends}
            phone={phone}
            legendNumbers={legends.map((_, index) => index + 3)}
            recordState={() => 'shown'}
            onRecordPlayed={() => undefined}
            onOpenLegend={() => undefined}
            onBackToFiles={() => undefined}
          />
        );
        expect(shape(container.firstElementChild!)).toBe(shape(buildPageContent(page, legends, volumeClasses(phone))));
        cleanup();
      }
    }
  });
});
