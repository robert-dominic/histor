// The case files in case.ts must match docs/content/mary-celeste/files.md: tag, title, the four sections, the theories.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkFilesDoc, docTheoryNames, listedTheoryNames, parseFilesDoc } from '@/lib/files-doc';
import { FILES_THEORY_MAP } from '../mary-celeste/files-map';
import { maryCeleste } from '../mary-celeste/case';

const doc = readFileSync('docs/content/mary-celeste/files.md', 'utf8');
const unlink = (s: string) => s.replace(/\{\{ref:[^|]+\|([^}]+)\}\}/g, '$1');
const retitle = (s: string) => Object.entries(FILES_THEORY_MAP).reduce((text, [name, { title }]) => text.split(name).join(title), s);
const { files } = parseFilesDoc(doc);

describe('docs/content/mary-celeste/files.md', () => {
  it('is sound: 26 files, the four sections, a valid tag, known theory names', () => {
    expect(checkFilesDoc(doc)).toEqual([]);
    expect(files).toHaveLength(26);
  });
  it('declares the names the mapping covers', () => {
    expect(docTheoryNames(doc).sort()).toEqual(Object.keys(FILES_THEORY_MAP).sort());
  });
});

describe('the case files in case.ts', () => {
  it('are the document\'s files, in order, with the same tag and title', () => {
    expect(maryCeleste.evidence.map(e => [e.status, e.title])).toEqual(files.map(f => [f.tag, f.title]));
  });
  it('carry the four sections word for word', () => {
    files.forEach((file, i) => {
      const e = maryCeleste.evidence[i];
      expect(unlink((e.detail ?? []).join('\n')), file.title).toBe(file.whatItIs);
      expect(unlink((e.whoSaid ?? []).join('\n')), file.title).toBe(file.whoSaid);
      expect(unlink((e.howSolid ?? []).join('\n')), file.title).toBe(file.howSolid);
      expect(e.couldSupport, file.title).toBe(retitle(file.couldSupport));
    });
  });
  it('point to the mapped theory ids', () => {
    files.forEach((file, i) => {
      const e = maryCeleste.evidence[i];
      const listed = listedTheoryNames(file.couldSupport).flatMap(name => FILES_THEORY_MAP[name].ids);
      const against = file.couldSupport.startsWith('It argues against');
      const mentioned = Object.keys(FILES_THEORY_MAP).filter(name => file.couldSupport.includes(name)).flatMap(name => FILES_THEORY_MAP[name].ids);
      const expected = new Set(listed.length > 0 ? listed : against ? [] : mentioned);
      expect(new Set(e.reading.supports), file.title).toEqual(expected);
      expect(new Set(e.reading.weakens), file.title).toEqual(against ? new Set(mentioned) : new Set());
    });
  });
  it('only name theories that exist', () => {
    const ids = new Set(maryCeleste.theories.map(t => t.id));
    for (const e of maryCeleste.evidence) {
      [...e.reading.supports, ...e.reading.weakens].forEach(id => expect(ids.has(id), e.id).toBe(true));
    }
  });
});
