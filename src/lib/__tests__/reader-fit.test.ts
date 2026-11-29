// src/lib/__tests__/reader-fit.test.ts
// Pages cut by what really fits: nothing lost, in order, no page over its room, the footer kept.
import { describe, expect, it } from 'vitest';
import { paginateFit, type ReaderBlock } from '@/lib/reader-pages';

/** A fake page: 100 units of room; a heading costs 10, a paragraph its length, the footer 30. */
const fits = (blocks: ReaderBlock[], footer: boolean) =>
  blocks.reduce((sum, block) => sum + 10 + block.paragraphs.reduce((inner, text) => inner + text.length, 0), footer ? 30 : 0) <= 100;
const text = (words: number) => Array.from({ length: words }, () => 'word').join(' ');

describe('paginateFit', () => {
  it('keeps short content on one page', () => {
    const pages = paginateFit([{ heading: 'A', paragraphs: ['Short.'] }], fits, false);
    expect(pages).toHaveLength(1);
  });

  it('never puts more on a page than fits, and loses no word', () => {
    const blocks: ReaderBlock[] = [
      { heading: 'A', paragraphs: [`${text(8)}. ${text(8)}.`, text(7)] },
      { heading: 'B', paragraphs: [text(40)] },
    ];
    const pages = paginateFit(blocks, fits, false);
    expect(pages.length).toBeGreaterThan(2);
    for (const page of pages) {
      expect(fits(page.blocks, false)).toBe(true);
    }
    const words = (list: ReaderBlock[]) => list.flatMap(block => block.paragraphs).join(' ').split(/\s+/).length;
    expect(pages.reduce((sum, page) => sum + words(page.blocks), 0)).toBe(words(blocks));
  });

  it('continues a cut block under its heading on the next page', () => {
    const pages = paginateFit([{ heading: 'B', paragraphs: [text(40)] }], fits, false);
    expect(pages.every(page => page.blocks[0]?.heading === 'B')).toBe(true);
  });

  it('gives the footer a page of its own when it does not fit under the last text', () => {
    const blocks = [{ heading: 'A', paragraphs: [text(14)] }];
    expect(paginateFit(blocks, fits, false)).toHaveLength(1);
    const pages = paginateFit(blocks, fits, true);
    expect(pages).toHaveLength(2);
    expect(pages[1]?.blocks).toEqual([]);
  });
});
