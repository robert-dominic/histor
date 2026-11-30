import { describe, expect, test } from 'vitest';
import { readingSeconds, wordAt, wordStarts, wordWeight } from '@/lib/voice-timing';

describe('voice timing', () => {
  test('longer words take longer, and a full stop leaves a bigger gap than a comma', () => {
    expect(wordWeight('ship')).toBeLessThan(wordWeight('industrial'));
    expect(wordWeight('York,')).toBeGreaterThan(wordWeight('York'));
    expect(wordWeight('York.')).toBeGreaterThan(wordWeight('York,'));
    expect(wordWeight('"ship".')).toBeGreaterThan(wordWeight('"ship"'));
  });

  test('the words start in order from 0 and all fit inside the clip', () => {
    const words = 'She was not a lucky ship. She was built in Nova Scotia, Canada.'.split(' ');
    const starts = wordStarts(words, 8);
    expect(starts[0]).toBe(0);
    expect(starts.every((start, i) => i === 0 || start > starts[i - 1])).toBe(true);
    expect(starts[starts.length - 1]).toBeLessThan(8);
    // The word after a full stop starts later than a plain word of the same length would.
    expect(starts[6] - starts[5]).toBeGreaterThan(starts[5] - starts[4]);
  });

  test('wordAt finds the word being spoken', () => {
    const starts = [0, 1, 2.5];
    expect([wordAt(starts, 0), wordAt(starts, 1.2), wordAt(starts, 9)]).toEqual([0, 1, 2]);
    expect(wordAt(starts, -1)).toBe(-1);
  });

  test('no duration, no words: nothing to time', () => {
    expect(wordStarts([], 5)).toEqual([]);
    expect(wordStarts(['a', 'b'], 0)).toEqual([0, 0]);
    expect(readingSeconds('One two three.')).toBeGreaterThan(0.6);
  });
});
