import { describe, expect, it } from 'vitest';
import { chapterCardText, toRoman } from '../chapter-card';

describe('chapter card', () => {
  it('writes Roman numerals', () => {
    expect([1, 2, 3, 4, 5, 6, 9, 14].map(toRoman)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI', 'IX', 'XIV']);
  });
  it('words the card from the chapter index and heading', () => {
    expect(chapterCardText(1, 'The voyage')).toEqual({ number: 'Chapter II.', title: 'The voyage.' });
    expect(chapterCardText(3, "What doesn't add up")).toEqual({ number: 'Chapter IV.', title: "What doesn't add up." });
  });
});
