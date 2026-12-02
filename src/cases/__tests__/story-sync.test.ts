// The hook, the story text and the closing modal in each case.ts must match docs/content/<case>/story.md word for word.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { maryCeleste } from '../mary-celeste/case';
import { jackTheRipper } from '../jack-the-ripper/case';

const strip = (s: string) => s.replace(/\{\{ref:[^|]+\|([^}]+)\}\}/g, '$1').replace(/\r/g, '').trim();

function chapters(doc: string) {
  const parts = doc.split(/^## /m).slice(1);
  return parts.map((p) => {
    const [title, ...rest] = p.split('\n');
    const body = rest.join('\n').replace(/\n---\s*$/m, '').trim();
    return { title: title.trim(), paragraphs: body.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && x !== '---') };
  });
}

describe.each([maryCeleste, jackTheRipper])('story text matches docs/content/$id/story.md', (caseData) => {
  const doc = readFileSync(`docs/content/${caseData.id}/story.md`, 'utf8');
  const all = chapters(doc);
  const chs = all.filter((c) => c.title.startsWith('Chapter'));

  it('has the same hook lines and dateline', () => {
    const hook = all.find((c) => c.title.startsWith('Hook'))!;
    const lines = hook.paragraphs.flatMap((p) => p.split('\n')).map((line) => line.trim());
    expect(caseData.hook.lines).toEqual(lines.filter((line) => !/^\*.*\*$/.test(line)));
    expect(`*${caseData.hook.dateline}*`).toBe(lines.find((line) => /^\*.*\*$/.test(line)));
  });

  it('has the same chapters and headings', () => {
    expect(caseData.story.map((s) => s.heading)).toEqual(chs.map((c) => c.title.replace(/^Chapter \d+: /, '')));
  });

  it('has the same words in every chapter', () => {
    chs.forEach((c, i) => {
      expect(caseData.story[i].body.map(strip), c.title).toEqual(c.paragraphs);
    });
  });

  it('has the same closing modal', () => {
    const closing = all.find((c) => c.title.startsWith('Closing'))!;
    const [prompt, ...rest] = closing.paragraphs;
    const body = rest.filter((p) => !p.startsWith('**['));
    expect(`**${caseData.fork.prompt}**`).toBe(prompt);
    expect(caseData.fork.body).toEqual(body);
    expect(`**[${caseData.fork.investigateLabel}]**`).toBe(rest.find((p) => p.startsWith('**[')));
  });
});
