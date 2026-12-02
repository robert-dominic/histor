// The narration library (`npm run voice:generate`) matches each case's story: a chapter's clips are one per step, or
// none; the hook has one per line (and perhaps one more, for the dateline); every clip exists.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import jackTheRipper from '@/cases/jack-the-ripper/case';
import { VOICE_LIBRARY } from '@/lib/voice-library';

describe.each([maryCeleste, jackTheRipper])('voice library: $id', caseData => {
  const library = VOICE_LIBRARY[caseData.id];
  test('has one entry per chapter', () => {
    expect(library.title).toHaveLength(caseData.story.length);
    expect(library.steps).toHaveLength(caseData.story.length);
  });
  test('a chapter has a clip for every step, or none', () => {
    library.steps.forEach((clips, index) => {
      expect(clips.length === 0 || clips.length === caseData.story[index].body.length).toBe(true);
    });
  });
  test('the hook has a clip per line, or one more for the dateline, or none', () => {
    expect([0, caseData.hook.lines.length, caseData.hook.lines.length + 1]).toContain(library.hook.length);
  });
  test('every clip listed is a file in public', () => {
    const all = [...library.title, ...library.steps.flat(), ...library.hook, ...(library.question === null ? [] : [library.question])].filter(Boolean);
    all.forEach(src => expect(existsSync(join(process.cwd(), 'public', src))).toBe(true));
  });
});

describe('the Ripper\'s narration', () => {
  const library = VOICE_LIBRARY[jackTheRipper.id];
  test('is complete: 32 clips, each mapped to its step, the hook\'s dateline read too', () => {
    expect(library.hook).toEqual([1, 2, 3, 4].map(n => `/audio/voice/jack-the-ripper/hook-${n}.mp3`));
    expect(library.title).toEqual([1, 2, 3, 4, 5].map(n => `/audio/voice/jack-the-ripper/title-${n}.mp3`));
    expect(library.steps.map(step => step.length)).toEqual([4, 3, 3, 6, 6]);
    library.steps.forEach((clips, c) => clips.forEach((src, k) => expect(src).toBe(`/audio/voice/jack-the-ripper/ch${c + 1}-${k + 1}.mp3`)));
    expect(library.question).toBe('/audio/voice/jack-the-ripper/question.mp3');
    const count = library.hook.length + library.title.length + library.steps.flat().length + 1;
    expect(count).toBe(32);
  });
  test('chapter 5 has six steps: the last two lines are steps of their own', () => {
    const body = jackTheRipper.story[4].body;
    expect(body).toHaveLength(6);
    expect(body[4]).toBe('For more than 130 years, people have asked who he was.');
    expect(body[5]).toBe('Very few asked who they were.');
  });
});
