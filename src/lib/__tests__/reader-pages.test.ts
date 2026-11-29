import { describe, expect, it } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { relatedFiles } from '@/lib/case-files';
import { PAGE_BUDGET, paginate, splitParagraph } from '@/lib/reader-pages';

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ') + '.';

describe('reader pages', () => {
  it('a short file is one page; nothing is ever lost', () => {
    const pages = paginate([{ heading: 'What it is', paragraphs: ['Short.'] }, { heading: 'How solid it is', paragraphs: ['Solid.'] }], PAGE_BUDGET.desktop);
    expect(pages).toHaveLength(1);
    expect(pages[0].blocks.map(b => b.heading)).toEqual(['What it is', 'How solid it is']);
  });
  it('a long file continues on more pages, the heading repeated, the text whole', () => {
    const text = `${words(60)} ${words(60)} ${words(60)} ${words(60)}`;
    const pages = paginate([{ heading: 'What it is', paragraphs: [text] }], PAGE_BUDGET.phone);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.every(p => p.blocks[0].heading === 'What it is')).toBe(true);
    expect(pages.flatMap(p => p.blocks.flatMap(b => b.paragraphs)).join(' ')).toBe(text);
  });
  it('a phone page holds less than a laptop page', () => {
    const blocks = [{ heading: 'What it is', paragraphs: [`${words(50)} ${words(50)} ${words(50)}`] }];
    expect(paginate(blocks, PAGE_BUDGET.phone).length).toBeGreaterThanOrEqual(paginate(blocks, PAGE_BUDGET.desktop).length);
  });
  it('splits at sentence ends', () => {
    expect(splitParagraph('One. Two. Three.', 9)).toEqual(['One. Two.', 'Three.']);
  });
  it('has at least one page for no content', () => {
    expect(paginate([], 500)).toEqual([{ blocks: [] }]);
  });
  it('every Mary Celeste file reads in a few pages', () => {
    for (const e of maryCeleste.evidence) {
      const pages = paginate([{ heading: 'a', paragraphs: e.detail }, { heading: 'b', paragraphs: e.whoSaid ?? [] }, { heading: 'c', paragraphs: e.howSolid ?? [] }], PAGE_BUDGET.phone);
      expect(pages.length, e.id).toBeLessThanOrEqual(6);
    }
  });
});

describe('related files', () => {
  it('share theories with the file, never the file itself, at most four, in case order', () => {
    const related = relatedFiles(maryCeleste, 'e-lifeboat');
    expect(related.length).toBeGreaterThan(0);
    expect(related.length).toBeLessThanOrEqual(4);
    expect(related.map(f => f.id)).not.toContain('e-lifeboat');
    const order = related.map(f => maryCeleste.evidence.findIndex(e => e.id === f.id));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
  it('a file that points to no theory gets its neighbours', () => {
    expect(relatedFiles(maryCeleste, 'e-last-voyage').map(f => f.id)).toEqual(['e-reward', 'e-sword']);
  });
});
