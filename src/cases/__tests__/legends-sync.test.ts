// Each case's legends in case.ts must preserve docs/content/<case>/legends.md word for word.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import maryCeleste from '../mary-celeste/case';
import jackTheRipper from '../jack-the-ripper/case';
import { checkLegendsDoc, parseLegendsDoc } from '@/lib/legends-doc';

describe.each([maryCeleste, jackTheRipper])('the legends of $id', (caseData) => {
  const doc = readFileSync(`docs/content/${caseData.id}/legends.md`, 'utf8');
  const parsed = parseLegendsDoc(doc);

  test('the document is sound and has seven full legends', () => {
    expect(checkLegendsDoc(doc)).toEqual([]);
    expect(parsed).toHaveLength(7);
  });

  test('carry the document titles, source lines, stories and record corrections word for word', () => {
    expect(caseData.legends).toBeDefined();
    expect(caseData.legends!.map(legend => ({
      title: legend.title,
      asToldIn: legend.asToldIn,
      body: legend.body,
      record: legend.record,
    }))).toEqual(parsed.map(legend => ({
      title: legend.title,
      asToldIn: legend.asToldIn,
      body: legend.body,
      record: legend.record,
    })));
  });

  test('give every retelling a stable id and a case source', () => {
    const sourceIds = new Set(caseData.sources.map(source => source.id));
    const ids = (caseData.legends ?? []).map(legend => legend.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const legend of caseData.legends ?? []) {
      expect(legend.id).toMatch(/^l-[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(legend.sources.length).toBeGreaterThan(0);
      legend.sources.forEach(source => expect(sourceIds.has(source)).toBe(true));
    }
  });
});
