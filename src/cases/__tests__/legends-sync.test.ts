// The Mary Celeste legends in case.ts must preserve docs/content/mary-celeste/legends.md word for word.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import maryCeleste from '../mary-celeste/case';
import { checkLegendsDoc, parseLegendsDoc } from '@/lib/legends-doc';

const doc = readFileSync('docs/content/mary-celeste/legends.md', 'utf8');
const parsed = parseLegendsDoc(doc);

describe('docs/content/mary-celeste/legends.md', () => {
  test('is sound and has seven full legends', () => {
    expect(checkLegendsDoc(doc)).toEqual([]);
    expect(parsed).toHaveLength(7);
  });
});

describe('the case legends in case.ts', () => {
  test('carry the document titles, source lines, stories and record corrections word for word', () => {
    expect(maryCeleste.legends).toBeDefined();
    expect(maryCeleste.legends!.map(legend => ({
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
    const sourceIds = new Set(maryCeleste.sources.map(source => source.id));
    for (const legend of maryCeleste.legends ?? []) {
      expect(legend.id).toMatch(/^l-[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(legend.sources.length).toBeGreaterThan(0);
      legend.sources.forEach(source => expect(sourceIds.has(source)).toBe(true));
    }
  });
});
