// The narration library (`npm run voice:generate`) matches the story: a chapter's clips are one per step, or none; every clip exists.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import maryCeleste from '@/cases/mary-celeste/case';
import { VOICE_LIBRARY } from '@/lib/voice-library';

describe('voice library', () => {
  const library = VOICE_LIBRARY[maryCeleste.id];
  test('has one entry per chapter', () => {
    expect(library.title).toHaveLength(maryCeleste.story.length);
    expect(library.steps).toHaveLength(maryCeleste.story.length);
  });
  test('a chapter has a clip for every step, or none', () => {
    library.steps.forEach((clips, index) => {
      expect(clips.length === 0 || clips.length === maryCeleste.story[index].body.length).toBe(true);
    });
  });
  test('every clip listed is a file in public', () => {
    const all = [...library.title, ...library.steps.flat(), ...(library.question === null ? [] : [library.question])].filter(Boolean);
    all.forEach(src => expect(existsSync(join(process.cwd(), 'public', src))).toBe(true));
  });
});
