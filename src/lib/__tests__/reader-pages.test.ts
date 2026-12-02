import { describe, expect, it } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { crossReferences, mentionedFiles, relatedFiles } from '@/lib/case-files';
import jackTheRipper from '@/cases/jack-the-ripper/case';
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
  it('the Mary Celeste mentions no file by number, so every file keeps its related files as before', () => {
    expect(crossReferences(maryCeleste).every(links => links.size === 0)).toBe(true);
    expect(relatedFiles(maryCeleste, 'e-lifeboat').map(f => f.id)).toEqual(['e-water', 'e-pump', 'e-belongings', 'e-hatches']);
  });
});

describe('related files follow cross-references', () => {
  const number = (n: number) => jackTheRipper.evidence[n - 1];
  const relatedNumbers = (n: number) => relatedFiles(jackTheRipper, number(n).id).map(file => jackTheRipper.evidence.indexOf(file) + 1);

  it.each([[7, 18], [3, 17], [5, 6], [6, 16], [10, 20], [21, 26], [17, 23]])('the Ripper: files %i and %i list each other', (a, b) => {
    expect(relatedNumbers(a)).toContain(b);
    expect(relatedNumbers(b)).toContain(a);
  });

  it('mentioned files come first, in case order; then the others; never itself, never twice, at most four', () => {
    expect(relatedNumbers(17).slice(0, 2)).toEqual([3, 23]);
    expect(relatedNumbers(6)[0]).toBe(5);
    jackTheRipper.evidence.forEach((_, at) => {
      const related = relatedNumbers(at + 1);
      expect(related).not.toContain(at + 1);
      expect(new Set(related).size).toBe(related.length);
      expect(related.length).toBeLessThanOrEqual(4);
    });
  });

  it('finds "file N" however it is written', () => {
    const base = jackTheRipper.evidence[0];
    expect(mentionedFiles({ ...base, detail: ['See file 18, and (file 7); File 21 too.'] }).sort((a, b) => a - b)).toEqual([6, 17, 20]);
  });

  it.each([maryCeleste, jackTheRipper])('$id: every "file N" mention points to a real file, and the link is two-way', caseData => {
    const links = crossReferences(caseData);
    caseData.evidence.forEach((file, at) => {
      for (const target of mentionedFiles(file)) {
        expect(target >= 0 && target < caseData.evidence.length, `${file.id} mentions file ${target + 1}`).toBe(true);
        expect(target, `${file.id} mentions itself`).not.toBe(at);
        const forward = relatedFiles(caseData, file.id).map(f => caseData.evidence.indexOf(f));
        const back = relatedFiles(caseData, caseData.evidence[target].id).map(f => caseData.evidence.indexOf(f));
        expect(forward, `${file.id} lists file ${target + 1}`).toContain(target);
        expect(back, `file ${target + 1} lists ${file.id}`).toContain(at);
      }
      for (const other of links[at]) {
        expect(links[other].has(at)).toBe(true);
      }
    });
  });
});

describe('the content check (Kiro hook)', () => {
  it('flags a missing section, a file with no tag and an unknown theory name', async () => {
    const { checkFilesDoc } = await import('@/lib/files-doc');
    const doc = [
      'Theory names used below:',
      '- **False alarm:** x.',
      '',
      '### 1. Untagged',
      '**What it is:** a',
      '**Who said it, and when:** b',
      '**How solid it is:** c',
      '**Could support:** False alarm.',
      '## RECORD',
      '### 2. Short',
      '**What it is:** a',
      '**Could support:** Ghosts.',
    ].join('\n');
    const problems = checkFilesDoc(doc);
    expect(problems.some(line => line.includes('File 1') && line.includes('no valid tag'))).toBe(true);
    expect(problems.some(line => line.includes('File 2') && line.includes('"Who said it, and when"'))).toBe(true);
    expect(problems.some(line => line.includes('"Ghosts"'))).toBe(true);
  });
});
