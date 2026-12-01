// src/lib/legends-doc.ts
// Reads a case's legends document (docs/content/<case>/legends.md). The document keeps each retelling whole: a title,
// an italic "As told in…" line, the legend's paragraphs, then one "The record:" paragraph.

export interface DocLegend {
  number: number;
  title: string;
  asToldIn: string;
  body: string[];
  record: string;
}

interface DraftLegend extends DocLegend {
  foundAsToldIn: boolean;
  foundRecord: boolean;
}

/** Every legend in the document, in order. Paragraphs retain their words, but Markdown's blank separators do not. */
export function parseLegendsDoc(text: string): DocLegend[] {
  const legends: DocLegend[] = [];
  let current: DraftLegend | null = null;
  let paragraph: string[] = [];

  const commitParagraph = () => {
    if (current === null || paragraph.length === 0) {
      paragraph = [];
      return;
    }
    const value = paragraph.join('\n').trim();
    paragraph = [];
    if (value === '') {
      return;
    }
    const record = /^\*\*The record:\*\*\s*(.*)$/s.exec(value);
    if (record !== null) {
      current.record = record[1].trim();
      current.foundRecord = current.record !== '';
      return;
    }
    if (current.asToldIn === '') {
      const asToldIn = /^\*(As told (?:in|by|on) .+)\*$/.exec(value);
      if (asToldIn !== null) {
        current.asToldIn = asToldIn[1];
        current.foundAsToldIn = true;
        return;
      }
    }
    if (current.foundRecord) {
      current.record = `${current.record}\n\n${value}`;
    } else {
      current.body.push(value);
    }
  };

  const close = () => {
    commitParagraph();
    if (current !== null) {
      legends.push({
        number: current.number,
        title: current.title,
        asToldIn: current.asToldIn,
        body: current.body,
        record: current.record,
      });
      current = null;
    }
  };

  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const heading = /^## (\d+)\. (.+)$/.exec(raw.trimEnd());
    if (heading !== null) {
      close();
      current = {
        number: Number(heading[1]),
        title: heading[2].trim(),
        asToldIn: '',
        body: [],
        record: '',
        foundAsToldIn: false,
        foundRecord: false,
      };
      continue;
    }
    if (current === null) {
      continue;
    }
    if (raw.trim() === '---') {
      commitParagraph();
      continue;
    }
    if (raw.trim() === '') {
      commitParagraph();
    } else {
      paragraph.push(raw.trimEnd());
    }
  }
  close();
  return legends;
}

/** Everything wrong with a legends document, one short line each. Empty documents are not valid legend sets. */
export function checkLegendsDoc(text: string): string[] {
  const legends = parseLegendsDoc(text);
  const problems: string[] = [];
  if (legends.length === 0) {
    return ['No legends (## N. Title) were found.'];
  }
  const seen = new Set<number>();
  legends.forEach((legend, index) => {
    const label = `Legend ${legend.number} (${legend.title})`;
    if (seen.has(legend.number)) {
      problems.push(`${label}: the number is used twice.`);
    }
    seen.add(legend.number);
    if (legend.number !== index + 1) {
      problems.push(`${label}: expected number ${index + 1}.`);
    }
    if (legend.asToldIn === '') {
      problems.push(`${label}: missing italic "As told in …" line.`);
    }
    if (legend.body.length === 0) {
      problems.push(`${label}: missing legend paragraphs.`);
    }
    if (legend.record === '') {
      problems.push(`${label}: missing "The record:" paragraph.`);
    }
  });
  return problems;
}
