// src/lib/voice-timing.ts
// The moving highlight's clock (narration): when each word of a step is spoken, estimated from the clip's length. A
// word's share of the time is its length (plus a little, so short words are not instant); a comma adds a small gap
// after it and a full stop (or ? ! : ;) a larger one. Pure.

/** A word's weight: its letters, a base for short words, and the gap that follows its punctuation. */
export const VOICE_WEIGHT = { base: 2, comma: 2.5, stop: 5 } as const;

export function wordWeight(word: string): number {
  const letters = word.replace(/[^\p{L}\p{N}]/gu, '').length;
  const tail = /[.?!…]["”')\]]*$/.test(word) || /[:;]["”')\]]*$/.test(word) ? VOICE_WEIGHT.stop : /,["”')\]]*$/.test(word) ? VOICE_WEIGHT.comma : 0;
  return VOICE_WEIGHT.base + letters + tail;
}

/**
 * When each word starts, in seconds, so that the last word ends with the clip. The gap after a word counts as part of
 * that word's slot (the highlight stays on it through the pause).
 */
export function wordStarts(words: string[], duration: number): number[] {
  if (words.length === 0 || !(duration > 0)) {
    return words.map(() => 0);
  }
  const weights = words.map(wordWeight);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let at = 0;
  return weights.map(weight => {
    const start = (at / total) * duration;
    at += weight;
    return start;
  });
}

/** The index of the word being spoken at `time` (the last one whose start has passed), or -1 before the first. */
export function wordAt(starts: number[], time: number): number {
  let found = -1;
  for (let i = 0; i < starts.length && starts[i] <= time; i += 1) {
    found = i;
  }
  return found;
}

/** A rough reading time in seconds for text with no recording (the sound is off): about 3.2 words a second, plus a beat. */
export function readingSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean);
  return words.reduce((sum, word) => sum + wordWeight(word), 0) * 0.07 + 0.6;
}
