// src/lib/__tests__/legend-volume.test.ts
// The bound volume's cutting rules, with a stand-in for measuring: a page holds a number of characters.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import {
  anchorOf,
  itemOfPage,
  legendStartPage,
  pageLabel,
  pageOfAnchor,
  paginateVolume,
  riffleTurns,
  spreadOf,
  volumeItems,
  volumeSize,
  volumeSpreads,
  volumeTitle,
  VOLUME_FRAME,
  type PageFits,
  type VolumePage,
} from '@/lib/legend-volume';
import type { CaseLegend } from '@/types/case';

const legends = maryCeleste.legends ?? [];

/** A page of `budget` characters: a head costs `head`, a record its text and `record` more. */
function budgetFits(all: readonly CaseLegend[], budget: number, head = 200, record = 120): PageFits {
  return page => {
    if (page.kind === 'title' || page.kind === 'end') {
      return true;
    }
    if (page.kind === 'contents') {
      return page.entries.length * 150 <= budget;
    }
    const text = page.fragments.reduce((sum, fragment) => sum + fragment.text.length, 0);
    return (page.head ? head : 0) + text + (page.record ? record + (all[page.legend]?.record.length ?? 0) : 0) <= budget;
  };
}

const words = (text: string) => text.split(/\s+/).filter(word => word !== '');

function legendPages(pages: VolumePage[], legend: number) {
  return pages.flatMap((page, index) => (page.kind === 'legend' && page.legend === legend ? [{ page, index }] : []));
}

/** Every rule the volume promises, for one cut. */
function expectWellCut(all: readonly CaseLegend[], pages: VolumePage[], fits: PageFits, { strict = true } = {}) {
  expect(pages[0]).toEqual({ kind: 'title' });
  expect(pages[1]?.kind).toBe('contents');
  // The end page closes the volume, once.
  expect(pages[pages.length - 1]).toEqual({ kind: 'end' });
  expect(pages.filter(page => page.kind === 'end')).toHaveLength(1);
  // Every contents entry once, in order.
  expect(pages.flatMap(page => (page.kind === 'contents' ? page.entries : []))).toEqual(all.map((_, index) => index));
  // A page too small for one word or one entry takes it anyway (`strict: false`): there, only the order is checked.
  if (strict) {
    pages.forEach((page, index) => expect(fits(page), `page ${index + 1} overflows`).toBe(true));
  }
  let lastIndex = -1;
  all.forEach((legend, legendIndex) => {
    const own = legendPages(pages, legendIndex);
    expect(own.length).toBeGreaterThan(0);
    // A legend starts on a new page, its own pages follow one another, and they come after the one before.
    expect(own[0].page.kind === 'legend' && own[0].page.head).toBe(true);
    expect(own.filter(({ page }) => page.kind === 'legend' && page.head)).toHaveLength(1);
    own.forEach(({ index }, at) => expect(index).toBe(own[0].index + at));
    expect(own[0].index).toBeGreaterThan(lastIndex);
    lastIndex = own[own.length - 1].index;
    // The record closes the legend: on its last page, and on no other.
    own.forEach(({ page }, at) => expect(page.kind === 'legend' && page.record).toBe(at === own.length - 1));
    // Every word once, in order, and no word cut: each piece is the paragraph's own text, from a word's start to a
    // word's end.
    const fragments = own.flatMap(({ page }) => (page.kind === 'legend' ? page.fragments : []));
    legend.body.forEach((paragraph, paragraphIndex) => {
      const pieces = fragments.filter(fragment => fragment.paragraph === paragraphIndex);
      expect(pieces.flatMap(piece => words(piece.text))).toEqual(words(paragraph));
      for (const piece of pieces) {
        expect(paragraph.slice(piece.start, piece.start + piece.text.length)).toBe(piece.text);
        expect(piece.start === 0 || /\s/.test(paragraph[piece.start - 1])).toBe(true);
        const after = paragraph[piece.start + piece.text.length];
        expect(after === undefined || /\s/.test(after)).toBe(true);
      }
    });
    expect(fragments.map(fragment => fragment.paragraph)).toEqual([...fragments.map(fragment => fragment.paragraph)].sort((a, b) => a - b));
  });
}

describe('cutting the volume into pages', () => {
  test('the Mary Celeste legends, at a laptop and a phone budget', () => {
    expect(legends.length).toBe(7);
    for (const budget of [1500, 900, 520]) {
      const fits = budgetFits(legends, budget);
      const pages = paginateVolume(legends, fits);
      expectWellCut(legends, pages, fits);
      expect(pages.length).toBeGreaterThan(legends.length + 2);
    }
  });

  test('a long paragraph breaks at a sentence end when a sentence fits', () => {
    const legend: CaseLegend = { id: 'l-x', title: 'X', asToldIn: 'As told in a test', body: ['One two three. Four five six. Seven eight nine.'], record: 'r', sources: ['s'] };
    const fits = budgetFits([legend], 32, 0, 0);
    const pages = paginateVolume([legend], fits);
    const texts = pages.flatMap(page => (page.kind === 'legend' ? page.fragments.map(fragment => fragment.text) : []));
    expect(texts).toEqual(['One two three. Four five six.', 'Seven eight nine.']);
  });

  test('when no sentence fits, it breaks between words, never inside one', () => {
    const legend: CaseLegend = { id: 'l-x', title: 'X', asToldIn: 'As told in a test', body: ['Alpha beta gamma delta epsilon zeta eta theta.'], record: 'r', sources: ['s'] };
    const fits = budgetFits([legend], 18, 0, 0);
    const pages = paginateVolume([legend], fits);
    const texts = pages.flatMap(page => (page.kind === 'legend' ? page.fragments.map(fragment => fragment.text) : []));
    expect(texts.join(' ')).toBe(legend.body[0]);
    texts.forEach(text => expect(text.length).toBeLessThanOrEqual(18));
  });

  test('the record goes overleaf when it does not fit under the last paragraph', () => {
    const legend: CaseLegend = { id: 'l-x', title: 'X', asToldIn: 'As told in a test', body: ['A short telling.'], record: 'A record that is long enough to need its own page.', sources: ['s'] };
    const pages = paginateVolume([legend], budgetFits([legend], 80, 20, 10));
    const own = legendPages(pages, 0).map(({ page }) => page);
    expect(own).toHaveLength(2);
    expect(own[1]).toMatchObject({ head: false, fragments: [], record: true });
  });

  test('a page too small for one word still moves the text on, word by word', () => {
    const legend: CaseLegend = { id: 'l-x', title: 'X', asToldIn: 'As told in a test', body: ['Extraordinarily long words.'], record: 'r', sources: ['s'] };
    const fits = budgetFits([legend], 3, 0, 0);
    const pages = paginateVolume([legend], fits);
    expectWellCut([legend], pages, fits, { strict: false });
  });

  test('any legends at any page size are cut by every rule', () => {
    const word = fc.stringMatching(/^[A-Za-z]{1,9}[.,!?]?$/);
    const paragraph = fc.array(word, { minLength: 1, maxLength: 40 }).map(list => list.join(' '));
    const legend = fc.record({
      body: fc.array(paragraph, { minLength: 1, maxLength: 6 }),
      record: paragraph,
    });
    fc.assert(
      fc.property(fc.array(legend, { minLength: 1, maxLength: 4 }), fc.integer({ min: 160, max: 1200 }), (made, budget) => {
        const all = made.map((each, index) => ({ id: `l-${index}`, title: `T${index}`, asToldIn: 'As told in a test', sources: ['s'], ...each })) as unknown as CaseLegend[];
        const fits = budgetFits(all, budget, 60, 40);
        expectWellCut(all, paginateVolume(all, fits), fits);
      }),
      { numRuns: 60 }
    );
  });
});

describe('the book: items, spreads and the reader\'s place', () => {
  const pages = paginateVolume(legends, budgetFits(legends, 900));

  test('on a laptop, open: the title page faces the contents, and the end page is the last page', () => {
    for (const cut of [pages, [...pages.slice(0, -1), pages[pages.length - 2], pages[pages.length - 1]]]) {
      const items = volumeItems(cut, { cover: false });
      const spreads = volumeSpreads(items.length, { cover: false, landscape: true });
      expect(items.every(item => item.kind === 'paper')).toBe(true);
      expect(spreads[0].map(index => items[index])).toMatchObject([{ kind: 'paper', number: 1, page: { kind: 'title' } }, { kind: 'paper', number: 2, page: { kind: 'contents' } }]);
      expect(pageLabel(items, spreads[0], cut.length)).toBe(`Pages 1–2 of ${cut.length}`);
      // Odd or even, the last spread ends on the end page: nothing after it, no blank page and no back cover.
      const last = spreads[spreads.length - 1];
      expect(last[last.length - 1]).toBe(items.length - 1);
      expect(items[items.length - 1]).toMatchObject({ kind: 'paper', page: { kind: 'end' } });
    }
  });

  test('on a phone, the closed cover, then one page at a time, title then contents, ending on the end page', () => {
    const items = volumeItems(pages, { cover: true });
    const spreads = volumeSpreads(items.length, { cover: true, landscape: false });
    expect(spreads.every(spread => spread.length === 1)).toBe(true);
    expect(items[0].kind).toBe('cover');
    expect(pageLabel(items, spreads[0], pages.length)).toBe('The cover');
    expect(items.slice(1, 3)).toMatchObject([{ page: { kind: 'title' } }, { page: { kind: 'contents' } }]);
    expect(pageLabel(items, spreads[1], pages.length)).toBe(`Page 1 of ${pages.length}`);
    expect(items[items.length - 1]).toMatchObject({ kind: 'paper', page: { kind: 'end' }, number: pages.length });
  });

  test('a jump of one or two spreads is one turn; a longer one riffles in three or four', () => {
    expect([0, 1, -1, 2, -2, 3, -3, 4, 9, -12].map(riffleTurns)).toEqual([0, 1, 1, 1, 1, 3, 3, 4, 4, 4]);
  });

  test('the end page keeps its place through a new cut', () => {
    const items = volumeItems(pages, { cover: false });
    const spreads = volumeSpreads(items.length, { cover: false, landscape: true });
    const anchor = anchorOf(items, spreads[spreads.length - 1].slice(-1));
    expect(anchor).toEqual({ kind: 'end' });
    const recut = paginateVolume(legends, budgetFits(legends, 520));
    expect(recut[pageOfAnchor(recut, anchor)]).toEqual({ kind: 'end' });
  });

  test('a legend\'s first page is found from its index, and the place survives a new cut', () => {
    const items = volumeItems(pages, { cover: true });
    const spreads = volumeSpreads(items.length, { cover: true, landscape: true });
    const start = legendStartPage(pages, 3);
    const item = itemOfPage(items, start);
    expect(items[item]).toMatchObject({ kind: 'paper', page: { kind: 'legend', legend: 3, head: true } });
    // Halfway through legend 3, cut again at a phone's size: the same words are on screen.
    const later = start + 1;
    const anchor = anchorOf(items, spreads[spreadOf(spreads, itemOfPage(items, later))]);
    const recut = paginateVolume(legends, budgetFits(legends, 520));
    const found = recut[pageOfAnchor(recut, anchor)];
    expect(found).toMatchObject({ kind: 'legend', legend: 3 });
  });

  test('the title reads as a title', () => {
    expect(volumeTitle('The Mary Celeste')).toBe('The Legends of the Mary Celeste');
    expect(volumeTitle('Jack the Ripper')).toBe('The Legends of Jack the Ripper');
  });
});

describe('the volume on screen', () => {
  test('always fully on screen, two pages about 0.7 as wide as tall, within 92% (1200px) by 84%', () => {
    fc.assert(
      fc.property(fc.integer({ min: 768, max: 3000 }), fc.integer({ min: 480, max: 2000 }), (width, height) => {
        const size = volumeSize(width, height);
        expect(size.phone).toBe(false);
        const bookWidth = 2 * size.pageWidth + 2 * size.edge;
        const bookHeight = size.pageHeight + 2 * size.edge;
        if (size.pageHeight > 280) {
          expect(bookWidth).toBeLessThanOrEqual(Math.min(width * VOLUME_FRAME.widthShare, VOLUME_FRAME.maxWidth) + 1);
          expect(bookHeight).toBeLessThanOrEqual(height * VOLUME_FRAME.heightShare + 1);
        }
        expect(Math.abs(size.pageWidth / size.pageHeight - VOLUME_FRAME.pageRatio)).toBeLessThan(0.01);
      })
    );
    expect(volumeSize(1440, 900)).toMatchObject({ phone: false, pageHeight: 738, pageWidth: 516 });
  });

  test('a phone gets one page, with a clear 16px margin at each side, under the header and above the controls', () => {
    expect(VOLUME_FRAME.phoneMargin).toBeGreaterThanOrEqual(16);
    for (const [width, height] of [[375, 667], [320, 568], [414, 896], [767, 1024]]) {
      const size = volumeSize(width, height);
      expect(size.phone).toBe(true);
      expect(size.pageWidth + 2 * (size.edge + VOLUME_FRAME.phoneMargin)).toBe(width);
      // The header, a margin, the book, the hint's row, the two-row control bar, a margin.
      const header = width >= 1024 ? VOLUME_FRAME.header.wide : VOLUME_FRAME.header.narrow;
      expect(header + 2 * VOLUME_FRAME.phoneMargin + size.pageHeight + 2 * size.edge + VOLUME_FRAME.phoneHint + VOLUME_FRAME.phoneControls).toBeLessThanOrEqual(height);
    }
  });
});
