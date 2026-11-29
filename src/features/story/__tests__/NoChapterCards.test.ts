// src/features/story/__tests__/NoChapterCards.test.ts
// The story flows straight from one chapter into the next: no card between chapters, nothing pinned.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

describe('the story has no chapter cards', () => {
  const source = readFileSync('src/features/story/ScrollStory.tsx', 'utf8');
  test('no card is drawn between chapters and no ScrollTrigger pins anything', () => {
    expect(source).not.toMatch(/data-story="card"|data-card=|pin:\s*true|pinSpacing/);
    expect(existsSync('src/lib/chapter-card.ts')).toBe(false);
  });
  test('"Play the story" crosses the page at the one reading pace', () => {
    expect(readFileSync('src/features/story/use-scroll-player.ts', 'utf8')).not.toMatch(/paceAt|paceRef/);
  });
});
