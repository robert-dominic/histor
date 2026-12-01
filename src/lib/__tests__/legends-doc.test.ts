// src/lib/__tests__/legends-doc.test.ts
import { describe, expect, test } from 'vitest';
import { checkLegendsDoc, parseLegendsDoc } from '@/lib/legends-doc';

const SOUND_LEGEND = `## 1. A telling
*As told in a newspaper, 1901*

The whole story, as it was told.

**The record:** The document says otherwise.
`;

describe('legends documents', () => {
  test('parses the title, source line, story paragraphs and separate correction', () => {
    expect(parseLegendsDoc(SOUND_LEGEND)).toEqual([
      {
        number: 1,
        title: 'A telling',
        asToldIn: 'As told in a newspaper, 1901',
        body: ['The whole story, as it was told.'],
        record: 'The document says otherwise.',
      },
    ]);
    expect(checkLegendsDoc(SOUND_LEGEND)).toEqual([]);
  });

  test('accepts an "As told by" source line and reports missing required parts', () => {
    const byline = SOUND_LEGEND.replace('As told in a newspaper, 1901', 'As told by sailors');
    expect(checkLegendsDoc(byline)).toEqual([]);
    expect(checkLegendsDoc('## 1. Missing pieces\n\nA story without its source or correction.\n')).toEqual([
      'Legend 1 (Missing pieces): missing italic "As told in …" line.',
      'Legend 1 (Missing pieces): missing "The record:" paragraph.',
    ]);
  });
});
