// The story text in case.ts must match docs/content/mary-celeste/story.md word for word.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { maryCeleste } from '../mary-celeste/case';

const strip = (s: string) => s.replace(/\{\{ref:[^|]+\|([^}]+)\}\}/g, '$1').replace(/\r/g, '').trim();

function chapters(doc: string) {
  const parts = doc.split(/^## /m).slice(1);
  return parts.map((p) => {
    const [title, ...rest] = p.split('\n');
    const body = rest.join('\n').replace(/\n---\s*$/m, '').trim();
    return { title: title.trim(), paragraphs: body.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && x !== '---') };
  });
}

describe('story text matches docs/content/mary-celeste/story.md', () => {
  const doc = readFileSync('docs/content/mary-celeste/story.md', 'utf8');
  const all = chapters(doc);
  const chs = all.filter((c) => c.title.startsWith('Chapter'));

  it('has the same chapters and headings', () => {
    expect(maryCeleste.story.map((s) => s.heading)).toEqual(chs.map((c) => c.title.replace(/^Chapter \d+: /, '')));
  });

  it('has the same words in every chapter', () => {
    chs.forEach((c, i) => {
      expect(maryCeleste.story[i].body.map(strip), c.title).toEqual(c.paragraphs);
    });
  });

  it('has the same closing modal', () => {
    const closing = all.find((c) => c.title.startsWith('Closing'))!;
    const [prompt, ...rest] = closing.paragraphs;
    const body = rest.filter((p) => !p.startsWith('**['));
    expect(`**${maryCeleste.fork.prompt}**`).toBe(prompt);
    expect(maryCeleste.fork.body).toEqual(body);
  });
});
