// Each case's files in case.ts must match docs/content/<case>/files.md: tag, title, the four sections, the theories.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkFilesDoc, docTheoryNames, listedTheoryNames, parseFilesDoc } from '@/lib/files-doc';
import { FILES_THEORY_MAP as MARY_CELESTE_MAP } from '../mary-celeste/files-map';
import { FILES_THEORY_MAP as RIPPER_MAP } from '../jack-the-ripper/files-map';
import { maryCeleste } from '../mary-celeste/case';
import { jackTheRipper } from '../jack-the-ripper/case';

const unlink = (s: string) => s.replace(/\{\{ref:[^|]+\|([^}]+)\}\}/g, '$1');

describe.each([
  { caseData: maryCeleste, map: MARY_CELESTE_MAP },
  { caseData: jackTheRipper, map: RIPPER_MAP },
])('the files of $caseData.id', ({ caseData, map }) => {
  const doc = readFileSync(`docs/content/${caseData.id}/files.md`, 'utf8');
  const retitle = (s: string) => Object.entries(map).reduce((text, [name, { title }]) => text.split(name).join(title), s);
  const { files } = parseFilesDoc(doc);

  it('the document is sound: 26 files, the four sections, a valid tag, known theory names', () => {
    expect(checkFilesDoc(doc)).toEqual([]);
    expect(files).toHaveLength(26);
  });
  it('the document declares the names the mapping covers', () => {
    expect(docTheoryNames(doc).sort()).toEqual(Object.keys(map).sort());
  });
  it('are the document\'s files, in order, with the same tag and title', () => {
    expect(caseData.evidence.map(e => [e.status, e.title])).toEqual(files.map(f => [f.tag, f.title]));
  });
  it('carry the four sections word for word', () => {
    files.forEach((file, i) => {
      const e = caseData.evidence[i];
      expect(unlink((e.detail ?? []).join('\n')), file.title).toBe(file.whatItIs);
      expect(unlink((e.whoSaid ?? []).join('\n')), file.title).toBe(file.whoSaid);
      expect(unlink((e.howSolid ?? []).join('\n')), file.title).toBe(file.howSolid);
      expect(e.couldSupport, file.title).toBe(retitle(file.couldSupport));
    });
  });
  it('point to the mapped theory ids, and away from those a file argues against', () => {
    files.forEach((file, i) => {
      const e = caseData.evidence[i];
      const listed = listedTheoryNames(file.couldSupport).flatMap(name => map[name].ids);
      const against = file.couldSupport.startsWith('It argues against');
      const mentioned = Object.keys(map).filter(name => file.couldSupport.includes(name)).flatMap(name => map[name].ids);
      const expected = new Set(listed.length > 0 ? listed : against ? [] : mentioned);
      expect(new Set(e.reading.supports), file.title).toEqual(expected);
      expect(new Set(e.reading.weakens), file.title).toEqual(against ? new Set(mentioned) : new Set());
    });
  });
  it('only name theories that exist, and sources the case has', () => {
    const ids = new Set(caseData.theories.map(t => t.id));
    const sources = new Set(caseData.sources.map(s => s.id));
    for (const e of caseData.evidence) {
      [...e.reading.supports, ...e.reading.weakens].forEach(id => expect(ids.has(id), e.id).toBe(true));
      e.sources.forEach(id => expect(sources.has(id), `${e.id}: ${id}`).toBe(true));
    }
  });
});

describe('the Ripper\'s theories', () => {
  it('are the six of files.md, with their standings and the claims the desk shows', () => {
    const doc = readFileSync('docs/content/jack-the-ripper/files.md', 'utf8');
    const rows = doc.split('\n').filter(line => /^\| .+ \(t-[a-z-]+\) \|/.test(line)).map(line => line.split('|').map(cell => cell.trim()));
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      const [, title, id] = /^(.+) \((t-[a-z-]+)\)$/.exec(row[1])!;
      const theory = jackTheRipper.theories.find(t => t.id === id)!;
      expect(theory.title, id).toBe(title);
      expect(theory.claim, id).toBe(row[2]);
      expect(theory.standingReason.endsWith(row[4]), id).toBe(true);
    }
    expect(jackTheRipper.theories.map(t => [t.id, t.title, t.standing])).toEqual([
      ['t-local', 'A local man nobody noticed', 'leading'],
      ['t-kosminski', 'The barber in the asylum', 'considered'],
      ['t-druitt', 'The lawyer in the river', 'considered'],
      ['t-doctor', 'A man with medical skill', 'considered'],
      ['t-royal', 'A royal cover-up', 'rejected'],
      ['t-sickert', "The painter's secret", 'rejected'],
    ]);
    expect(jackTheRipper.closeThreshold).toBe(6);
  });
  it('the files that argue against a theory weaken it', () => {
    const weakens = (title: string) => jackTheRipper.evidence.find(e => e.title === title)!.reading.weakens;
    expect(weakens('The painter was in France')).toEqual(['t-sickert']);
    expect(weakens('Who really wrote the letters?')).toEqual(['t-sickert']);
  });
});
